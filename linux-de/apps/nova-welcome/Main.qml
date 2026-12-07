import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaWelcome

Window {
    id: win
    visible: true
    width: 780
    height: 540
    title: backend.isUpgrade ? ("What's New in NOVA DE " + backend.currentVersion) : "Welcome to NOVA Desktop"
    color: NovaTheme.surface

    WelcomeBackend {
        id: backend
        onInstallFinished: Qt.quit()
    }

    property int step: 0
    property var selectedApps: ["helium", "ghostty", "fish", "zed"]

    Component.onCompleted: {
        // Auto-recommend Lite-GPU on <= 8 GB RAM or software rendering
        if (!backend.isUpgrade && NovaTheme.recommendLiteGpu(SystemBridge.memTotalMb, SystemBridge.softwareRenderer))
            NovaTheme.liteGpu = true
    }

    function toggleApp(id) {
        var c = selectedApps.slice()
        var idx = c.indexOf(id)
        if (idx >= 0) c.splice(idx, 1); else c.push(id)
        selectedApps = c
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 26
        spacing: 16

        // Step Progress Dots
        RowLayout {
            Layout.fillWidth: true
            Text {
                text: backend.isUpgrade
                      ? ("Upgraded from " + backend.previousVersion + " → " + backend.currentVersion)
                      : "NOVA Desktop Setup"
                color: NovaTheme.accent; font.pixelSize: 13; font.weight: Font.Bold
            }
            Item { Layout.fillWidth: true }
            Text { text: "Step " + (win.step + 1) + " of 4"; color: NovaTheme.inkMuted; font.pixelSize: 12 }
        }

        // STEP 0: Welcome / What's New
        GlassSurface {
            visible: win.step === 0
            Layout.fillWidth: true; Layout.fillHeight: true; radius: 18
            ColumnLayout {
                anchors.centerIn: parent; width: parent.width - 64; spacing: 12
                Text {
                    text: backend.isUpgrade ? "Welcome to Your Upgraded NOVA DE" : "Clean. Native. Zero-GTK."
                    color: NovaTheme.ink; font.pixelSize: 28; font.weight: Font.Bold
                }
                Text {
                    Layout.fillWidth: true
                    text: "NOVA DE pairs macOS-grade Liquid Glass clarity with GNOME's clean workflow — compiled natively in C++20 & QtQuick 6 so your system stays fast and responsive."
                    color: NovaTheme.inkMuted; font.pixelSize: 14; wrapMode: Text.WordWrap
                }
                Text {
                    text: "Detected Hardware: " + SystemBridge.memTotalMb + " MB RAM • GPU: " + SystemBridge.gpuName
                    color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.DemiBold
                }
            }
        }

        // STEP 1: GPU & Performance Profile
        GlassSurface {
            visible: win.step === 1
            Layout.fillWidth: true; Layout.fillHeight: true; radius: 18
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 24; spacing: 14
                Text { text: "Graphics & Performance Mode"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                RowLayout {
                    Layout.fillWidth: true; spacing: 12
                    NovaButton {
                        Layout.fillWidth: true; implicitHeight: 90
                        accent: NovaTheme.liteGpu
                        text: "Lite-GPU Speed Mode (Recommended for Low-Spec)\nSkips live multi-pass blur shaders for maximum FPS & battery"
                        onClicked: NovaTheme.liteGpu = true
                    }
                    NovaButton {
                        Layout.fillWidth: true; implicitHeight: 90
                        accent: !NovaTheme.liteGpu
                        text: "Full Optical Liquid Glass\nLive wallpaper MultiEffect blur & specular refraction"
                        onClicked: NovaTheme.liteGpu = false
                    }
                }
                Item { Layout.fillHeight: true }
            }
        }

        // STEP 2: Theme & Style
        GlassSurface {
            visible: win.step === 2
            Layout.fillWidth: true; Layout.fillHeight: true; radius: 18
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 24; spacing: 14
                Text { text: "Choose Your Appearance"; color: NovaTheme.ink; font.pixelSize: 20; font.weight: Font.Bold }
                RowLayout {
                    Layout.fillWidth: true; spacing: 10
                    Repeater {
                        model: ["light", "dark", "midnight"]
                        delegate: NovaButton {
                            required property string modelData
                            Layout.fillWidth: true; implicitHeight: 54
                            accent: NovaTheme.mode === modelData
                            text: modelData.charAt(0).toUpperCase() + modelData.slice(1)
                            onClicked: NovaTheme.mode = modelData
                        }
                    }
                }
                RowLayout {
                    Text { text: "Clear Liquid Glass (vs Tinted)"; color: NovaTheme.ink; font.pixelSize: 13 }
                    Item { Layout.fillWidth: true }
                    NovaSwitch { checked: NovaTheme.clearGlass; onToggled: NovaTheme.clearGlass = checked }
                }
                RowLayout {
                    Text { text: "Subtle UI Sound Effects"; color: NovaTheme.ink; font.pixelSize: 13 }
                    Item { Layout.fillWidth: true }
                    NovaSwitch { checked: NovaTheme.soundsEnabled; onToggled: NovaTheme.soundsEnabled = checked }
                }
                Item { Layout.fillHeight: true }
            }
        }

        // STEP 3: Choose Built-in Apps (Helium Browser, Ghostty + fish, Zed, etc.)
        GlassSurface {
            visible: win.step === 3
            Layout.fillWidth: true; Layout.fillHeight: true; radius: 18
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 20; spacing: 10
                Text { text: "Select Built-in Applications for Your Desktop"; color: NovaTheme.ink; font.pixelSize: 18; font.weight: Font.Bold }
                ListView {
                    Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 6
                    model: backend.catalog
                    delegate: Rectangle {
                        required property var modelData
                        width: ListView.view.width; height: 52; radius: 11
                        readonly property bool chosen: win.selectedApps.indexOf(modelData.id) >= 0
                        color: chosen ? Qt.alpha(NovaTheme.accent, 0.22) : NovaTheme.hover
                        border.color: chosen ? NovaTheme.accent : NovaTheme.border
                        RowLayout {
                            anchors.fill: parent; anchors.margins: 10; spacing: 10
                            ThemedIcon { width: 28; height: 28; name: modelData.icon || "system-software-install" }
                            ColumnLayout {
                                Layout.fillWidth: true; spacing: 1
                                Text { text: modelData.name; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                                Text { text: modelData.description; color: NovaTheme.inkMuted; font.pixelSize: 11; elide: Text.ElideRight; Layout.fillWidth: true }
                            }
                            NovaSwitch {
                                checked: chosen
                                onToggled: win.toggleApp(modelData.id)
                            }
                        }
                    }
                }
                Text {
                    visible: backend.logText !== ""
                    Layout.fillWidth: true
                    text: backend.logText
                    color: NovaTheme.inkMuted; font.family: "JetBrains Mono"; font.pixelSize: 11
                    maximumLineCount: 3; elide: Text.ElideRight
                }
            }
        }

        // Navigation Footer
        RowLayout {
            Layout.fillWidth: true
            NovaButton {
                visible: win.step > 0
                text: "Back"
                onClicked: win.step--
            }
            NovaButton {
                flat: true
                text: "Skip Setup"
                onClicked: { backend.applyPresets(); backend.markCompleted(); Qt.quit() }
            }
            Item { Layout.fillWidth: true }
            NovaButton {
                visible: win.step < 3
                accent: true
                text: "Continue →"
                onClicked: win.step++
            }
            NovaButton {
                visible: win.step === 3
                accent: true
                enabled: !backend.installing
                text: backend.installing ? "Applying…" : "Finish & Apply"
                onClicked: backend.installSelected(win.selectedApps)
            }
        }
    }
}
