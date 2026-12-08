import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaStore

Window {
    id: win
    visible: true
    width: 960
    height: 640
    title: "Nova Software Store"
    color: NovaTheme.surface

    StoreBackend { id: store }
    ExtensionManager { id: extMgr }

    property string tab: "featured" // featured | pacman | flatpak | extensions

    Component.onCompleted: {
        var args = Qt.application.arguments
        var pendingQuery = ""
        for (var i = 1; i < args.length; i++) {
            if (args[i] === "--tab" && i + 1 < args.length) {
                var t = args[i + 1]
                if (t === "featured" || t === "pacman" || t === "flatpak" || t === "extensions")
                    win.tab = t
                i++
            } else if (args[i] === "--search" && i + 1 < args.length) {
                pendingQuery = args[i + 1]
                i++
            }
        }
        if (pendingQuery !== "") {
            if (win.tab !== "pacman" && win.tab !== "flatpak")
                win.tab = "pacman"
            searchBox.text = pendingQuery
            if (win.tab === "pacman") store.searchPacman(pendingQuery)
            else store.searchFlatpak(pendingQuery)
        }
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        // Headerbar
        Rectangle {
            Layout.fillWidth: true; height: 48; color: NovaTheme.elevated; border.color: NovaTheme.border
            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 14; anchors.rightMargin: 14; spacing: 8
                Text { text: "Nova Software"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold }
                Item { width: 12 }
                Repeater {
                    model: [
                        { id: "featured", label: "Featured" },
                        { id: "pacman", label: "Arch Packages" },
                        { id: "flatpak", label: "Flatpaks" },
                        { id: "extensions", label: "NOVA Extensions" }
                    ]
                    delegate: NovaButton {
                        required property var modelData
                        accent: win.tab === modelData.id
                        text: modelData.label
                        onClicked: win.tab = modelData.id
                    }
                }
                Item { Layout.fillWidth: true }
                TextField {
                    id: searchBox
                    visible: win.tab === "pacman" || win.tab === "flatpak"
                    implicitWidth: 220; implicitHeight: 32
                    placeholderText: win.tab === "pacman" ? "Search official Arch repos…" : "Search Flathub…"
                    placeholderTextColor: NovaTheme.inkMuted
                    color: NovaTheme.ink; leftPadding: 10
                    background: Rectangle { radius: 8; color: NovaTheme.hover }
                    onAccepted: {
                        if (win.tab === "pacman") store.searchPacman(text)
                        else store.searchFlatpak(text)
                    }
                }
                NovaButton {
                    visible: win.tab === "pacman" || win.tab === "flatpak"
                    text: "Search"
                    onClicked: {
                        if (win.tab === "pacman") store.searchPacman(searchBox.text)
                        else store.searchFlatpak(searchBox.text)
                    }
                }
            }
        }

        // Featured Curated Apps
        ListView {
            visible: win.tab === "featured"
            Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 14; spacing: 8; clip: true
            model: store.featured
            delegate: GlassSurface {
                required property var modelData
                width: ListView.view.width; height: 68; radius: 14
                RowLayout {
                    anchors.fill: parent; anchors.margins: 12; spacing: 12
                    ThemedIcon { width: 38; height: 38; name: modelData.icon || "system-software-install" }
                    ColumnLayout {
                        Layout.fillWidth: true; spacing: 2
                        Text { text: modelData.name + "  (" + modelData.source + ")"; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold }
                        Text { text: modelData.description; color: NovaTheme.inkMuted; font.pixelSize: 12; elide: Text.ElideRight; Layout.fillWidth: true }
                    }
                    NovaButton {
                        enabled: !store.busy
                        accent: !modelData.installed
                        text: modelData.installed ? "Installed" : "Install"
                        onClicked: if (!modelData.installed) store.installPackage(modelData.package, modelData.source)
                    }
                }
            }
        }

        // Search Results (Pacman / Flatpak)
        ListView {
            visible: win.tab === "pacman" || win.tab === "flatpak"
            Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 14; spacing: 6; clip: true
            model: store.searchResults
            delegate: Rectangle {
                required property var modelData
                width: ListView.view.width; height: 60; radius: 12; color: NovaTheme.hover; border.color: NovaTheme.border
                RowLayout {
                    anchors.fill: parent; anchors.margins: 10; spacing: 10
                    ColumnLayout {
                        Layout.fillWidth: true
                        Text { text: modelData.name + "  [" + modelData.repo + "]"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                        Text { text: modelData.description; color: NovaTheme.inkMuted; font.pixelSize: 12; elide: Text.ElideRight; Layout.fillWidth: true }
                    }
                    NovaButton {
                        enabled: !store.busy
                        accent: !modelData.installed
                        danger: modelData.installed
                        text: modelData.installed ? "Remove" : "Install"
                        onClicked: {
                            if (modelData.installed) store.removePackage(modelData.package, modelData.source)
                            else store.installPackage(modelData.package, modelData.source)
                        }
                    }
                }
            }
        }

        // NOVA Extensions Manager
        ColumnLayout {
            visible: win.tab === "extensions"
            Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 14; spacing: 8
            RowLayout {
                Layout.fillWidth: true
                Text { text: "Installed Shell Extensions"; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold }
                Item { Layout.fillWidth: true }
                NovaButton {
                    accent: true; text: "Open Extension Studio IDE"
                    onClicked: SystemBridge.launchDetached("nova-ext-studio", [])
                }
            }
            ListView {
                Layout.fillWidth: true; Layout.fillHeight: true; spacing: 6; clip: true
                model: extMgr.extensions
                delegate: GlassSurface {
                    required property var modelData
                    width: ListView.view.width; height: 58; radius: 12
                    RowLayout {
                        anchors.fill: parent; anchors.margins: 12
                        ColumnLayout {
                            Layout.fillWidth: true
                            Text { text: modelData.name + "  (" + (modelData.slot || "invalid") + ")"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                            Text { text: modelData.description || modelData.error || modelData.id; color: NovaTheme.inkMuted; font.pixelSize: 11 }
                        }
                        NovaSwitch {
                            enabled: modelData.valid
                            checked: modelData.enabled
                            onToggled: { extMgr.setEnabled(modelData.id, checked); extMgr.reloadShell() }
                        }
                    }
                }
            }
        }

        // Transaction Log Drawer
        Rectangle {
            visible: store.logOutput !== ""
            Layout.fillWidth: true; height: 110; color: "#0d1117"; border.color: NovaTheme.border
            ScrollView {
                anchors.fill: parent; anchors.margins: 8
                TextArea {
                    readOnly: true; text: store.logOutput; color: "#cbd5e1"
                    font.family: "JetBrains Mono"; font.pixelSize: 11; background: Item {}
                }
            }
        }
    }
}
