import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaWelcome

Window {
    id: win
    visible: true
    width: 820
    height: 580
    title: backend.isUpgrade ? ("What's New in NOVA DE " + backend.currentVersion) : "Welcome to NOVA Desktop"
    color: NovaTheme.surface

    onActiveChanged: {
        if (active) backend.refreshCatalog()
    }

    WelcomeBackend {
        id: backend
        onInstallFinished: Qt.quit()
    }

    property int step: 0
    property string storeMode: "starter" // starter | search
    property var selectedApps: ["helium", "ghostty", "fish", "zed"]
    property var extraPackages: []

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

    function toggleExtraPackage(pkg) {
        var c = extraPackages.slice()
        var idx = c.indexOf(pkg)
        if (idx >= 0) c.splice(idx, 1); else c.push(pkg)
        extraPackages = c
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 24
        spacing: 14

        // Step Progress Header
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

        // STEP 3: Choose Built-in Apps & Access Nova Software Store
        GlassSurface {
            visible: win.step === 3
            Layout.fillWidth: true; Layout.fillHeight: true; radius: 18
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 18; spacing: 10

                // Header + Full Nova Store Launcher Banner
                RowLayout {
                    Layout.fillWidth: true; spacing: 8
                    ColumnLayout {
                        Layout.fillWidth: true; spacing: 2
                        Text {
                            text: "Choose Your Applications"
                            color: NovaTheme.ink; font.pixelSize: 18; font.weight: Font.Bold
                        }
                        Text {
                            text: "Pick starter apps below, search Arch packages inline, or open the full Nova Software Store."
                            color: NovaTheme.inkMuted; font.pixelSize: 12; elide: Text.ElideRight; Layout.fillWidth: true
                        }
                    }
                    NovaButton {
                        accent: true
                        text: "Open Nova Software Store ↗"
                        onClicked: backend.openStore("featured", "")
                    }
                }

                // Mode Switcher & Store Quick-Jump Pills
                RowLayout {
                    Layout.fillWidth: true; spacing: 8
                    NovaButton {
                        accent: win.storeMode === "starter"
                        text: "Starter Bundle (" + win.selectedApps.length + ")"
                        onClicked: win.storeMode = "starter"
                    }
                    NovaButton {
                        accent: win.storeMode === "search"
                        text: win.extraPackages.length > 0
                              ? ("Search Arch Store (+" + win.extraPackages.length + " queued)")
                              : "Search Arch Store"
                        onClicked: {
                            win.storeMode = "search"
                            inlineSearchField.forceActiveFocus()
                        }
                    }
                    Item { Layout.fillWidth: true }
                    NovaButton {
                        text: "Flatpaks in Store ↗"
                        onClicked: backend.openStore("flatpak", "")
                    }
                    NovaButton {
                        text: "Extensions ↗"
                        onClicked: backend.openStore("extensions", "")
                    }
                }

                // VIEW A: Curated Starter Applications
                ListView {
                    visible: win.storeMode === "starter"
                    Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 6
                    model: backend.catalog
                    delegate: Rectangle {
                        required property var modelData
                        width: ListView.view.width; height: 54; radius: 11
                        readonly property bool chosen: win.selectedApps.indexOf(modelData.id) >= 0
                        color: chosen ? Qt.alpha(NovaTheme.accent, 0.22) : NovaTheme.hover
                        border.color: chosen ? NovaTheme.accent : NovaTheme.border
                        RowLayout {
                            anchors.fill: parent; anchors.margins: 10; spacing: 10
                            ThemedIcon { width: 28; height: 28; name: modelData.icon || "system-software-install" }
                            ColumnLayout {
                                Layout.fillWidth: true; spacing: 1
                                RowLayout {
                                    spacing: 8
                                    Text { text: modelData.name; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                                    Rectangle {
                                        visible: modelData.installed === true
                                        radius: 6
                                        color: Qt.alpha(NovaTheme.accent, 0.25)
                                        implicitWidth: instLabel.implicitWidth + 10
                                        implicitHeight: 18
                                        Text {
                                            id: instLabel
                                            anchors.centerIn: parent
                                            text: "Installed"
                                            color: NovaTheme.ink
                                            font.pixelSize: 10
                                            font.weight: Font.DemiBold
                                        }
                                    }
                                }
                                Text { text: modelData.description; color: NovaTheme.inkMuted; font.pixelSize: 11; elide: Text.ElideRight; Layout.fillWidth: true }
                            }
                            NovaSwitch {
                                checked: chosen
                                onToggled: win.toggleApp(modelData.id)
                            }
                        }
                    }
                }

                // VIEW B: Inline Arch Package Search + Open in Full Store
                ColumnLayout {
                    visible: win.storeMode === "search"
                    Layout.fillWidth: true; Layout.fillHeight: true; spacing: 8

                    RowLayout {
                        Layout.fillWidth: true; spacing: 8
                        TextField {
                            id: inlineSearchField
                            Layout.fillWidth: true
                            implicitHeight: 34
                            placeholderText: "Search thousands of Arch packages (e.g. firefox, vlc, discord, gimp, steam)…"
                            placeholderTextColor: NovaTheme.inkMuted
                            color: NovaTheme.ink
                            font.pixelSize: 13
                            leftPadding: 12
                            background: Rectangle { radius: 9; color: NovaTheme.hover; border.color: NovaTheme.border }
                            onAccepted: backend.searchArchPackages(text)
                        }
                        NovaButton {
                            accent: true
                            enabled: !backend.searching
                            text: backend.searching ? "Searching…" : "Search"
                            onClicked: backend.searchArchPackages(inlineSearchField.text)
                        }
                        NovaButton {
                            text: "Browse in Store ↗"
                            onClicked: backend.openStore("pacman", inlineSearchField.text)
                        }
                    }

                    ListView {
                        Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 6
                        model: backend.storeResults
                        delegate: Rectangle {
                            required property var modelData
                            width: ListView.view.width; height: 52; radius: 10
                            readonly property bool queued: win.extraPackages.indexOf(modelData.package) >= 0
                            color: queued ? Qt.alpha(NovaTheme.accent, 0.22) : NovaTheme.hover
                            border.color: queued ? NovaTheme.accent : NovaTheme.border
                            RowLayout {
                                anchors.fill: parent; anchors.margins: 10; spacing: 10
                                ColumnLayout {
                                    Layout.fillWidth: true; spacing: 1
                                    Text {
                                        text: modelData.name + "  [" + modelData.repo + "]" + (modelData.installed ? " • Installed" : "")
                                        color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold
                                    }
                                    Text {
                                        text: modelData.description
                                        color: NovaTheme.inkMuted; font.pixelSize: 11; elide: Text.ElideRight; Layout.fillWidth: true
                                    }
                                }
                                NovaButton {
                                    enabled: !modelData.installed
                                    accent: queued
                                    text: modelData.installed ? "Installed" : (queued ? "Selected ✓" : "+ Get")
                                    onClicked: win.toggleExtraPackage(modelData.package)
                                }
                            }
                        }

                        Text {
                            anchors.centerIn: parent
                            visible: backend.storeResults.length === 0 && !backend.searching
                            text: "Search above to add extra packages to setup, or click 'Open Nova Software Store ↗' for the full store."
                            color: NovaTheme.inkMuted
                            font.pixelSize: 12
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
            Layout.fillWidth: true; spacing: 8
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
            NovaButton {
                text: "Nova Store ↗"
                onClicked: backend.openStore("featured", "")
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
                text: backend.installing
                      ? "Applying…"
                      : (win.extraPackages.length > 0
                         ? ("Finish & Install (+" + win.extraPackages.length + ")")
                         : "Finish & Apply")
                onClicked: backend.installSelected(win.selectedApps, win.extraPackages)
            }
        }
    }
}
