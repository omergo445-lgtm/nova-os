import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaShell

Window {
    id: cc
    property bool open: false
    property ExtensionManager extMgr
    visible: open
    width: 332
    height: contentCol.implicitHeight + 28
    color: "transparent"
    title: "NOVA Control Center"

    LayerSurface {
        id: ls
        window: cc
        layer: "overlay"
        anchors: ["top", "right"]
        marginTop: 34
        marginRight: 10
        keyboard: "ondemand"
        scope: "nova-control-center"
    }

    onOpenChanged: if (open) ls.apply()

    GlassSurface {
        anchors.fill: parent
        radius: 20
        elevated: true

        ColumnLayout {
            id: contentCol
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.margins: 14
            spacing: 10

            // Top Bento Toggles (2x2)
            GridLayout {
                columns: 2
                columnSpacing: 8
                rowSpacing: 8
                Layout.fillWidth: true

                NovaButton {
                    Layout.fillWidth: true
                    implicitHeight: 46
                    accent: SystemBridge.wifiEnabled
                    text: SystemBridge.wifiEnabled ? ("Wi-Fi • " + (SystemBridge.wifiSsid || "On")) : "Wi-Fi Off"
                    onClicked: SystemBridge.setWifiEnabled(!SystemBridge.wifiEnabled)
                }
                NovaButton {
                    Layout.fillWidth: true
                    implicitHeight: 46
                    accent: SystemBridge.bluetoothEnabled
                    text: SystemBridge.bluetoothEnabled ? "Bluetooth On" : "Bluetooth Off"
                    onClicked: SystemBridge.setBluetoothEnabled(!SystemBridge.bluetoothEnabled)
                }
                NovaButton {
                    Layout.fillWidth: true
                    implicitHeight: 46
                    accent: NotificationServer.dnd
                    text: NotificationServer.dnd ? "Focus: DND" : "Notifications"
                    onClicked: NotificationServer.dnd = !NotificationServer.dnd
                }
                NovaButton {
                    Layout.fillWidth: true
                    implicitHeight: 46
                    accent: NovaTheme.liteGpu
                    text: NovaTheme.liteGpu ? "Lite-GPU: Fast" : "Full Glass"
                    onClicked: NovaTheme.liteGpu = !NovaTheme.liteGpu
                }
            }

            // Appearance Mode Switcher (Light / Dark / Midnight)
            RowLayout {
                Layout.fillWidth: true
                spacing: 6
                Repeater {
                    model: ["light", "dark", "midnight"]
                    delegate: NovaButton {
                        required property string modelData
                        Layout.fillWidth: true
                        accent: NovaTheme.mode === modelData
                        text: modelData.charAt(0).toUpperCase() + modelData.slice(1)
                        onClicked: NovaTheme.mode = modelData
                    }
                }
            }

            // Display Brightness Pill Slider
            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2
                RowLayout {
                    Layout.fillWidth: true
                    Text { text: "Display"; color: NovaTheme.ink; font.pixelSize: 12; font.weight: Font.DemiBold }
                    Item { Layout.fillWidth: true }
                    Text { text: SystemBridge.brightness + "%"; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                }
                NovaSlider {
                    Layout.fillWidth: true
                    from: 5; to: 100
                    value: SystemBridge.brightness
                    onMoved: SystemBridge.setBrightness(Math.round(value))
                }
            }

            // PipeWire Audio Pill Slider
            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2
                RowLayout {
                    Layout.fillWidth: true
                    Text { text: "Sound"; color: NovaTheme.ink; font.pixelSize: 12; font.weight: Font.DemiBold }
                    Item { Layout.fillWidth: true }
                    Text { text: SystemBridge.muted ? "Muted" : (SystemBridge.volume + "%"); color: NovaTheme.inkMuted; font.pixelSize: 12 }
                }
                NovaSlider {
                    Layout.fillWidth: true
                    from: 0; to: 100
                    value: SystemBridge.volume
                    onMoved: SystemBridge.setVolume(Math.round(value))
                }
            }

            // Extension Control Center Tiles
            Flow {
                Layout.fillWidth: true
                spacing: 8
                Repeater {
                    model: cc.extMgr ? cc.extMgr.forSlot("controlcenter.tile") : []
                    delegate: ExtensionSlot {
                        required property var modelData
                        source: modelData.source || ""
                    }
                }
            }

            // MPRIS2 Now Playing Card
            Rectangle {
                visible: MprisBridge.hasPlayer
                Layout.fillWidth: true
                implicitHeight: 54
                radius: 12
                color: NovaTheme.hover
                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 10
                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 1
                        Text {
                            Layout.fillWidth: true
                            text: MprisBridge.title || MprisBridge.player
                            color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.DemiBold
                            elide: Text.ElideRight
                        }
                        Text {
                            Layout.fillWidth: true
                            text: MprisBridge.artist || MprisBridge.player
                            color: NovaTheme.inkMuted; font.pixelSize: 11
                            elide: Text.ElideRight
                        }
                    }
                    NovaButton { flat: true; text: "⏮"; onClicked: MprisBridge.previous() }
                    NovaButton { accent: true; text: MprisBridge.playing ? "❚❚" : "▶"; onClicked: MprisBridge.playPause() }
                    NovaButton { flat: true; text: "⏭"; onClicked: MprisBridge.next() }
                }
            }

            // Footer Actions
            RowLayout {
                Layout.fillWidth: true
                NovaButton {
                    Layout.fillWidth: true
                    text: "Settings"
                    onClicked: { cc.open = false; SystemBridge.launchDetached("nova-settings", []) }
                }
                NovaButton {
                    Layout.fillWidth: true
                    text: "Screenshot"
                    onClicked: { cc.open = false; SystemBridge.launchDetached("nova-capture", []) }
                }
            }
        }
    }
}
