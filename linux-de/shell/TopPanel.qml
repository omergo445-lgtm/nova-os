import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaShell

Window {
    id: bar
    width: Screen.width > 0 ? Screen.width : 1440
    height: 28
    color: "transparent"
    title: "NOVA Top Panel"

    property ExtensionManager extMgr
    property string osdKind: ""
    signal requestSpotlight()
    signal requestControlCenter()
    signal requestNotifications()
    signal requestLock()

    LayerSurface {
        window: bar
        layer: "top"
        anchors: ["top", "left", "right"]
        exclusiveZone: 28
        scope: "nova-panel"
    }

    property bool novaMenuOpen: false
    property string clockText: Qt.formatDateTime(new Date(), "ddd MMM d  HH:mm")

    Timer {
        interval: 10000; running: true; repeat: true
        onTriggered: bar.clockText = Qt.formatDateTime(new Date(), "ddd MMM d  HH:mm")
    }

    Timer {
        id: osdTimer
        interval: 1800
        onTriggered: bar.osdKind = ""
    }

    function flashOsd(kind) {
        bar.osdKind = kind
        osdTimer.restart()
    }

    GlassSurface {
        anchors.fill: parent
        radius: 0
        backdrop: NovaTheme.wallpaper ? ("file://" + NovaTheme.wallpaper) : ""
        backdropRect: Qt.rect(0, 0, bar.width, bar.height)
        backdropSize: Qt.size(bar.width, Screen.height > 0 ? Screen.height : 900)
    }

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: 10
        anchors.rightMargin: 10
        spacing: 10

        // Left: Monochrome NOVA Emblem + GNOME Dynamic Workspace Pill
        Row {
            spacing: 8
            Layout.alignment: Qt.AlignVCenter

            Rectangle {
                width: 68; height: 22; radius: 11
                color: novaMa.containsMouse || bar.novaMenuOpen ? NovaTheme.hover : "transparent"
                Row {
                    anchors.centerIn: parent
                    spacing: 5
                    // Clean geometric NOVA 4-point star
                    Canvas {
                        width: 12; height: 12
                        anchors.verticalCenter: parent.verticalCenter
                        onPaint: {
                            var ctx = getContext("2d")
                            ctx.clearRect(0, 0, 12, 12)
                            ctx.fillStyle = NovaTheme.ink.toString()
                            ctx.beginPath()
                            ctx.moveTo(6, 0); ctx.lineTo(7.7, 4.3); ctx.lineTo(12, 6)
                            ctx.lineTo(7.7, 7.7); ctx.lineTo(6, 12); ctx.lineTo(4.3, 7.7)
                            ctx.lineTo(0, 6); ctx.lineTo(4.3, 4.3); ctx.closePath(); ctx.fill()
                        }
                        Connections { target: NovaTheme; function onChanged() { parent.children[0].requestPaint() } }
                    }
                    Text {
                        text: "NOVA"
                        color: NovaTheme.ink
                        font.family: NovaTheme.fontFamily
                        font.pixelSize: 12
                        font.weight: Font.DemiBold
                    }
                }
                MouseArea {
                    id: novaMa
                    anchors.fill: parent
                    hoverEnabled: true
                    onClicked: bar.novaMenuOpen = !bar.novaMenuOpen
                }
            }

            // GNOME-style dynamic animated Workspace Pill Indicator
            Rectangle {
                height: 22
                width: wsRow.implicitWidth + 14
                radius: 11
                color: NovaTheme.hover
                Row {
                    id: wsRow
                    anchors.centerIn: parent
                    spacing: 5
                    Repeater {
                        model: ShellService.workspaceCount
                        delegate: Rectangle {
                            required property int index
                            readonly property bool active: (index + 1) === ShellService.workspace
                            width: active ? 18 : 6
                            height: 6
                            radius: 3
                            color: active ? NovaTheme.ink : NovaTheme.inkMuted
                            Behavior on width { NumberAnimation { duration: 180; easing.type: Easing.OutCubic } }
                            MouseArea {
                                anchors.fill: parent
                                anchors.margins: -3
                                onClicked: ShellService.goToWorkspace(index + 1)
                            }
                        }
                    }
                }
                WheelHandler {
                    onWheel: (ev) => {
                        var next = ShellService.workspace + (ev.angleDelta.y > 0 ? -1 : 1)
                        if (next >= 1 && next <= ShellService.workspaceCount)
                            ShellService.goToWorkspace(next)
                    }
                }
            }

            // Activities / Spotlight Pill
            Rectangle {
                height: 22; width: 72; radius: 11
                color: spotMa.containsMouse ? NovaTheme.hover : "transparent"
                Text {
                    anchors.centerIn: parent
                    text: "Search"
                    color: NovaTheme.ink
                    font.family: NovaTheme.fontFamily
                    font.pixelSize: 12
                }
                MouseArea {
                    id: spotMa; anchors.fill: parent; hoverEnabled: true
                    onClicked: bar.requestSpotlight()
                }
            }
        }

        Item { Layout.fillWidth: true }

        // Center: Morphing Live Dynamic Pill (OSD or MPRIS2 Media)
        Rectangle {
            visible: bar.osdKind !== "" || MprisBridge.hasPlayer
            height: 22
            Layout.preferredWidth: Math.min(280, pillContent.implicitWidth + 20)
            radius: 11
            color: NovaTheme.active
            border.color: NovaTheme.border
            Behavior on Layout.preferredWidth { NumberAnimation { duration: 200; easing.type: Easing.OutCubic } }

            Row {
                id: pillContent
                anchors.centerIn: parent
                spacing: 8
                Text {
                    text: bar.osdKind === "volume"
                          ? ("Volume " + (SystemBridge.muted ? "Muted" : SystemBridge.volume + "%"))
                          : bar.osdKind === "brightness"
                            ? ("Display " + SystemBridge.brightness + "%")
                            : (MprisBridge.playing ? "▶ " : "❚❚ ") + (MprisBridge.title || MprisBridge.player)
                    color: NovaTheme.ink
                    font.family: NovaTheme.fontFamily
                    font.pixelSize: 12
                    font.weight: Font.Medium
                    elide: Text.ElideRight
                }
            }
            MouseArea {
                anchors.fill: parent
                onClicked: if (MprisBridge.hasPlayer) MprisBridge.playPause()
            }
        }

        Item { Layout.fillWidth: true }

        // Right: Extension Pills + Control Center Cluster + Clock
        Row {
            spacing: 6
            Layout.alignment: Qt.AlignVCenter

            Repeater {
                model: bar.extMgr ? bar.extMgr.forSlot("topbar.pill") : []
                delegate: ExtensionSlot {
                    required property var modelData
                    anchors.verticalCenter: parent.verticalCenter
                    source: modelData.source || ""
                }
            }

            Rectangle {
                height: 22
                width: statusRow.implicitWidth + 16
                radius: 11
                color: ccMa.containsMouse ? NovaTheme.hover : "transparent"
                Row {
                    id: statusRow
                    anchors.centerIn: parent
                    spacing: 8
                    Text {
                        text: SystemBridge.wifiEnabled ? (SystemBridge.wifiSsid || "Wi-Fi") : "Offline"
                        color: NovaTheme.ink; font.pixelSize: 12; font.family: NovaTheme.fontFamily
                    }
                    Text {
                        text: SystemBridge.muted ? "Muted" : (SystemBridge.volume + "%")
                        color: NovaTheme.ink; font.pixelSize: 12; font.family: NovaTheme.fontFamily
                    }
                    Text {
                        visible: SystemBridge.batteryPercent >= 0
                        text: (SystemBridge.charging ? "⚡" : "") + SystemBridge.batteryPercent + "%"
                        color: NovaTheme.ink; font.pixelSize: 12; font.family: NovaTheme.fontFamily
                    }
                }
                MouseArea {
                    id: ccMa; anchors.fill: parent; hoverEnabled: true
                    onClicked: bar.requestControlCenter()
                }
            }

            Rectangle {
                height: 22
                width: clockLbl.implicitWidth + 16
                radius: 11
                color: clkMa.containsMouse ? NovaTheme.hover : "transparent"
                Text {
                    id: clockLbl
                    anchors.centerIn: parent
                    text: bar.clockText
                    color: NovaTheme.ink
                    font.family: NovaTheme.fontFamily
                    font.pixelSize: 12
                    font.weight: Font.Medium
                }
                MouseArea {
                    id: clkMa; anchors.fill: parent; hoverEnabled: true
                    onClicked: bar.requestNotifications()
                }
            }
        }
    }

    // NOVA System Menu Popup Window
    Window {
        id: menuWin
        visible: bar.novaMenuOpen
        width: 230; height: 268
        color: "transparent"
        flags: Qt.FramelessWindowHint | Qt.Tool | Qt.WindowStaysOnTopHint
        x: 10; y: 32

        LayerSurface {
            window: menuWin
            layer: "overlay"
            anchors: ["top", "left"]
            marginTop: 32; marginLeft: 10
            scope: "nova-menu"
        }

        GlassSurface {
            anchors.fill: parent
            radius: 12
            elevated: true
            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 6
                spacing: 2
                Repeater {
                    model: [
                        { label: "System Settings…", cmd: "nova-settings" },
                        { label: "Software Store…", cmd: "nova-store" },
                        { label: "Extension Studio…", cmd: "nova-ext-studio" },
                        { label: "Welcome & Setup…", cmd: "nova-welcome" },
                        { label: "Lock Screen", action: "lock" },
                        { label: "Suspend", power: "suspend" },
                        { label: "Log Out", power: "logout" },
                        { label: "Reboot…", power: "reboot" },
                        { label: "Power Off…", power: "poweroff" }
                    ]
                    delegate: NovaButton {
                        required property var modelData
                        Layout.fillWidth: true
                        flat: true
                        danger: modelData.power === "poweroff"
                        text: modelData.label
                        onClicked: {
                            bar.novaMenuOpen = false
                            if (modelData.cmd) SystemBridge.launchDetached(modelData.cmd, [])
                            else if (modelData.action === "lock") bar.requestLock()
                            else if (modelData.power) SystemBridge.powerAction(modelData.power)
                        }
                    }
                }
            }
        }
    }
}
