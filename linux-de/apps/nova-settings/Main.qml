import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaSettings

Window {
    id: win
    visible: true
    width: 920
    height: 620
    title: "System Settings"
    color: NovaTheme.surface

    SettingsBackend { id: backend }
    ExtensionManager { id: extMgr }

    property string page: "appearance"

    RowLayout {
        anchors.fill: parent
        spacing: 0

        // GNOME-Minimal Floating Liquid Glass Category Sidebar
        GlassSurface {
            Layout.preferredWidth: 224
            Layout.fillHeight: true
            Layout.margins: 8
            radius: 14

            ColumnLayout {
                anchors.fill: parent; anchors.margins: 10; spacing: 4
                Text { text: "NOVA Settings"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold; Layout.bottomMargin: 6 }

                Repeater {
                    model: [
                        { id: "appearance", label: "Appearance & Glass" },
                        { id: "wallpaper", label: "Wallpapers" },
                        { id: "dock", label: "Dock & Workspaces" },
                        { id: "wifi", label: "Wi-Fi & Bluetooth" },
                        { id: "sound", label: "Sound & Displays" },
                        { id: "extensions", label: "Extensions" },
                        { id: "shortcuts", label: "Keyboard Shortcuts" },
                        { id: "about", label: "About NOVA DE" }
                    ]
                    delegate: NovaButton {
                        required property var modelData
                        Layout.fillWidth: true
                        accent: win.page === modelData.id
                        flat: win.page !== modelData.id
                        text: modelData.label
                        onClicked: {
                            win.page = modelData.id
                            if (modelData.id === "wifi") backend.scanWifi()
                        }
                    }
                }
                Item { Layout.fillHeight: true }
            }
        }

        // Page Body
        Flickable {
            Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 18
            contentHeight: pageCol.implicitHeight
            clip: true

            ColumnLayout {
                id: pageCol
                width: parent.width
                spacing: 14

                // APPEARANCE & LIQUID GLASS
                ColumnLayout {
                    visible: win.page === "appearance"
                    Layout.fillWidth: true; spacing: 12
                    Text { text: "Appearance & Liquid Glass"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }

                    RowLayout {
                        Layout.fillWidth: true; spacing: 8
                        Repeater {
                            model: ["light", "dark", "midnight"]
                            delegate: NovaButton {
                                required property string modelData
                                Layout.fillWidth: true; implicitHeight: 46
                                accent: NovaTheme.mode === modelData
                                text: modelData.charAt(0).toUpperCase() + modelData.slice(1)
                                onClicked: NovaTheme.mode = modelData
                            }
                        }
                    }

                    GlassSurface {
                        Layout.fillWidth: true; implicitHeight: 220; radius: 14
                        ColumnLayout {
                            anchors.fill: parent; anchors.margins: 14; spacing: 10
                            RowLayout {
                                Text { text: "Lite-GPU Speed Mode (Low-Spec Friendly)"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaSwitch { checked: NovaTheme.liteGpu; onToggled: NovaTheme.liteGpu = checked }
                            }
                            RowLayout {
                                Text { text: "Clear Liquid Glass (vs Tinted)"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaSwitch { checked: NovaTheme.clearGlass; onToggled: NovaTheme.clearGlass = checked }
                            }
                            RowLayout {
                                Text { text: "Auto Accent from Wallpaper"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaSwitch { checked: NovaTheme.autoAccent; onToggled: NovaTheme.autoAccent = checked }
                            }
                            RowLayout {
                                Text { text: "Optical Blur Radius (" + NovaTheme.blurRadius + " px)"; color: NovaTheme.ink }
                                NovaSlider {
                                    Layout.fillWidth: true; from: 8; to: 56; value: NovaTheme.blurRadius
                                    onMoved: NovaTheme.blurRadius = Math.round(value)
                                }
                            }
                            Row {
                                spacing: 8
                                Repeater {
                                    model: ["#4c9aff", "#38bdf8", "#818cf8", "#2dd4bf", "#f43f5e", "#f59e0b", "#a855f7"]
                                    delegate: Rectangle {
                                        required property string modelData
                                        width: 24; height: 24; radius: 12; color: modelData
                                        border.color: "white"; border.width: NovaTheme.accent.toString() === modelData ? 2 : 0
                                        MouseArea { anchors.fill: parent; onClicked: NovaTheme.accent = modelData }
                                    }
                                }
                            }
                        }
                    }
                }

                // WALLPAPERS
                ColumnLayout {
                    visible: win.page === "wallpaper"
                    Layout.fillWidth: true; spacing: 12
                    Text { text: "Wallpapers"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                    Flow {
                        Layout.fillWidth: true; spacing: 10
                        Repeater {
                            model: NovaTheme.builtinWallpapers()
                            delegate: Rectangle {
                                required property string modelData
                                width: 200; height: 126; radius: 12; clip: true
                                border.color: NovaTheme.wallpaper === modelData ? NovaTheme.accent : NovaTheme.border
                                border.width: NovaTheme.wallpaper === modelData ? 3 : 1
                                Image { anchors.fill: parent; anchors.margins: 2; source: "file://" + modelData; fillMode: Image.PreserveAspectCrop }
                                MouseArea { anchors.fill: parent; onClicked: NovaTheme.wallpaper = modelData }
                            }
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        TextField {
                            id: customWp
                            Layout.fillWidth: true; placeholderText: "/path/to/custom/wallpaper.png"
                            placeholderTextColor: NovaTheme.inkMuted; color: NovaTheme.ink
                            background: Rectangle { radius: 8; color: NovaTheme.hover }
                        }
                        NovaButton { accent: true; text: "Apply Path"; onClicked: if (customWp.text !== "") NovaTheme.wallpaper = customWp.text }
                    }
                }

                // DOCK & WORKSPACES
                ColumnLayout {
                    visible: win.page === "dock"
                    Layout.fillWidth: true; spacing: 12
                    Text { text: "Dock & Workspaces"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                    GlassSurface {
                        Layout.fillWidth: true; implicitHeight: 130; radius: 14
                        ColumnLayout {
                            anchors.fill: parent; anchors.margins: 14; spacing: 10
                            RowLayout {
                                Text { text: "Parabolic Cursor Magnification"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaSwitch { checked: NovaTheme.dockMagnify; onToggled: NovaTheme.dockMagnify = checked }
                            }
                            RowLayout {
                                Text { text: "Dock Icon Size (" + NovaTheme.dockIconSize + " px)"; color: NovaTheme.ink }
                                NovaSlider {
                                    Layout.fillWidth: true; from: 36; to: 68; value: NovaTheme.dockIconSize
                                    onMoved: NovaTheme.dockIconSize = Math.round(value)
                                }
                            }
                        }
                    }
                }

                // WI-FI & BLUETOOTH
                ColumnLayout {
                    visible: win.page === "wifi"
                    Layout.fillWidth: true; spacing: 12
                    Text { text: "Wi-Fi & Bluetooth"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                    RowLayout {
                        Text { text: "Wi-Fi Radio"; color: NovaTheme.ink; Layout.fillWidth: true }
                        NovaSwitch { checked: SystemBridge.wifiEnabled; onToggled: SystemBridge.setWifiEnabled(checked) }
                        NovaButton { text: "Scan"; onClicked: backend.scanWifi() }
                    }
                    RowLayout {
                        Text { text: "Bluetooth"; color: NovaTheme.ink; Layout.fillWidth: true }
                        NovaSwitch { checked: SystemBridge.bluetoothEnabled; onToggled: SystemBridge.setBluetoothEnabled(checked) }
                    }
                    Repeater {
                        model: backend.wifiNetworks
                        delegate: Rectangle {
                            required property var modelData
                            Layout.fillWidth: true; height: 40; radius: 10; color: NovaTheme.hover
                            RowLayout {
                                anchors.fill: parent; anchors.margins: 10
                                Text { text: (modelData.active ? "✓ " : "") + modelData.ssid + " (" + modelData.signal + "%)"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaButton { visible: !modelData.active; text: "Connect"; onClicked: backend.connectWifi(modelData.ssid, "") }
                            }
                        }
                    }
                }

                // SOUND & DISPLAYS
                ColumnLayout {
                    visible: win.page === "sound"
                    Layout.fillWidth: true; spacing: 12
                    Text { text: "Sound & Displays"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                    RowLayout {
                        Text { text: "Master Volume (" + SystemBridge.volume + "%)"; color: NovaTheme.ink }
                        NovaSlider { Layout.fillWidth: true; from: 0; to: 100; value: SystemBridge.volume; onMoved: SystemBridge.setVolume(Math.round(value)) }
                    }
                    RowLayout {
                        Text { text: "Display Brightness (" + SystemBridge.brightness + "%)"; color: NovaTheme.ink }
                        NovaSlider { Layout.fillWidth: true; from: 5; to: 100; value: SystemBridge.brightness; onMoved: SystemBridge.setBrightness(Math.round(value)) }
                    }
                    RowLayout {
                        Text { text: "UI Soundscapes"; color: NovaTheme.ink; Layout.fillWidth: true }
                        NovaSwitch { checked: NovaTheme.soundsEnabled; onToggled: NovaTheme.soundsEnabled = checked }
                    }
                    Text { text: "Active Displays:\n" + backend.displaySummary; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                }

                // EXTENSIONS
                ColumnLayout {
                    visible: win.page === "extensions"
                    Layout.fillWidth: true; spacing: 10
                    RowLayout {
                        Text { text: "NOVA Extensions"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold; Layout.fillWidth: true }
                        NovaButton { accent: true; text: "Open Extension Studio"; onClicked: SystemBridge.launchDetached("nova-ext-studio", []) }
                    }
                    Repeater {
                        model: extMgr.extensions
                        delegate: Rectangle {
                            required property var modelData
                            Layout.fillWidth: true; height: 48; radius: 10; color: NovaTheme.hover
                            RowLayout {
                                anchors.fill: parent; anchors.margins: 10
                                Text { text: modelData.name + "  [" + (modelData.slot || "invalid") + "]"; color: NovaTheme.ink; Layout.fillWidth: true }
                                NovaSwitch {
                                    enabled: modelData.valid; checked: modelData.enabled
                                    onToggled: { extMgr.setEnabled(modelData.id, checked); extMgr.reloadShell() }
                                }
                            }
                        }
                    }
                }

                // SHORTCUTS
                ColumnLayout {
                    visible: win.page === "shortcuts"
                    Layout.fillWidth: true; spacing: 8
                    RowLayout {
                        Text { text: "Keyboard Shortcuts"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold; Layout.fillWidth: true }
                        NovaButton { text: "Reload Compositor"; onClicked: backend.reloadCompositor() }
                    }
                    Repeater {
                        model: backend.shortcuts()
                        delegate: Rectangle {
                            required property var modelData
                            Layout.fillWidth: true; height: 38; radius: 9; color: NovaTheme.hover
                            RowLayout {
                                anchors.fill: parent; anchors.margins: 10
                                Text { text: modelData.desc; color: NovaTheme.ink; Layout.fillWidth: true }
                                Text { text: modelData.keys; color: NovaTheme.accent; font.family: "JetBrains Mono"; font.pixelSize: 12 }
                            }
                        }
                    }
                }

                // ABOUT
                ColumnLayout {
                    visible: win.page === "about"
                    Layout.fillWidth: true; spacing: 10
                    Text { text: "NOVA Desktop Environment"; color: NovaTheme.ink; font.pixelSize: 22; font.weight: Font.Bold }
                    Text { text: "Zero-GTK Native C++20 + QtQuick 6 + Wayland Desktop"; color: NovaTheme.inkMuted }
                    Text { text: "Host: " + SystemBridge.hostName + "\nKernel: " + SystemBridge.kernel + "\nGPU: " + SystemBridge.gpuName + "\nMemory: " + SystemBridge.memUsedMb + " / " + SystemBridge.memTotalMb + " MB"; color: NovaTheme.ink; lineHeight: 1.4 }
                    NovaButton {
                        accent: true; text: "Launch Welcome & App Selector Wizard"
                        onClicked: SystemBridge.launchDetached("nova-welcome", [])
                    }
                }
            }
        }
    }
}
