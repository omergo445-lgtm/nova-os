import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core

Window {
    id: win
    visible: true
    width: 1080
    height: 660
    title: "Nova Extension Studio"
    color: NovaTheme.surface

    ExtensionManager { id: mgr }

    property var activeExt: null
    property string activeFile: "Main.qml"
    property string statusMsg: "Ready — pick an extension or scaffold a new template."
    property int previewEpoch: 0

    function openExtension(ext) {
        activeExt = ext
        activeFile = (ext.slot === "spotlight.command") ? "manifest.json" : (ext.entry || "Main.qml")
        loadBuffer()
    }

    function loadBuffer() {
        if (!activeExt) return
        editor.text = mgr.readFile(activeExt.path + "/" + activeFile)
        refreshPreview()
    }

    function saveBuffer() {
        if (!activeExt) return
        mgr.writeFile(activeExt.path + "/" + activeFile, editor.text)
        mgr.reload()
        refreshPreview()
        statusMsg = "Saved " + activeFile
    }

    function refreshPreview() {
        if (!activeExt || activeExt.slot === "spotlight.command") {
            previewSlot.source = ""
            return
        }
        mgr.clearComponentCache()
        previewEpoch++
        previewSlot.source = "file://" + activeExt.path + "/" + (activeExt.entry || "Main.qml") + "?v=" + previewEpoch
    }

    Shortcut { sequence: "Ctrl+S"; onActivated: win.saveBuffer() }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        // Top IDE Toolbar
        Rectangle {
            Layout.fillWidth: true; height: 44
            color: NovaTheme.elevated; border.color: NovaTheme.border

            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 12; anchors.rightMargin: 12; spacing: 8
                Text { text: "Nova Extension Studio"; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold }
                NovaButton { accent: true; text: "+ New Extension"; onClicked: newPopup.open() }
                Item { Layout.fillWidth: true }
                NovaButton {
                    enabled: win.activeExt !== null
                    text: "Save & Test Preview (Ctrl+S)"
                    onClicked: win.saveBuffer()
                }
                NovaButton {
                    enabled: win.activeExt !== null
                    accent: true
                    text: "Hot-Reload in Live Desktop"
                    onClicked: {
                        win.saveBuffer()
                        mgr.reloadShell()
                        win.statusMsg = "Hot-reloaded into running nova-shell (<50 ms, zero logout)!"
                    }
                }
                NovaButton {
                    enabled: win.activeExt !== null
                    text: "Export .novaext"
                    onClicked: {
                        win.saveBuffer()
                        var out = mgr.exportBundle(win.activeExt.id)
                        win.statusMsg = out ? ("Exported bundle: " + out) : "Export failed (is bsdtar installed?)"
                    }
                }
            }
        }

        // 3-Pane IDE Body
        RowLayout {
            Layout.fillWidth: true; Layout.fillHeight: true; spacing: 0

            // Left: Installed & User Extensions + Files
            GlassSurface {
                Layout.preferredWidth: 230; Layout.fillHeight: true; Layout.margins: 8; radius: 14
                ColumnLayout {
                    anchors.fill: parent; anchors.margins: 10; spacing: 6
                    Text { text: "Extensions"; color: NovaTheme.inkMuted; font.pixelSize: 11; font.weight: Font.Bold }
                    ListView {
                        Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 4
                        model: mgr.extensions
                        delegate: Rectangle {
                            required property var modelData
                            width: ListView.view.width; height: 46; radius: 9
                            color: win.activeExt && win.activeExt.id === modelData.id ? NovaTheme.active : NovaTheme.hover
                            ColumnLayout {
                                anchors.fill: parent; anchors.margins: 8; spacing: 1
                                Text { text: modelData.name; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.DemiBold; elide: Text.ElideRight; Layout.fillWidth: true }
                                Text { text: (modelData.slot || "invalid") + (modelData.user ? " • user" : " • system"); color: NovaTheme.inkMuted; font.pixelSize: 11 }
                            }
                            MouseArea { anchors.fill: parent; onClicked: win.openExtension(modelData) }
                        }
                    }

                    RowLayout {
                        visible: win.activeExt !== null
                        Layout.fillWidth: true
                        NovaButton {
                            Layout.fillWidth: true
                            accent: win.activeFile === "Main.qml"
                            enabled: win.activeExt && win.activeExt.slot !== "spotlight.command"
                            text: "Main.qml"
                            onClicked: { win.activeFile = "Main.qml"; win.loadBuffer() }
                        }
                        NovaButton {
                            Layout.fillWidth: true
                            accent: win.activeFile === "manifest.json"
                            text: "manifest.json"
                            onClicked: { win.activeFile = "manifest.json"; win.loadBuffer() }
                        }
                    }
                }
            }

            // Center: QML / Manifest Editor + Quick API Insert Strip
            ColumnLayout {
                Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 8; spacing: 6

                RowLayout {
                    Layout.fillWidth: true; spacing: 6
                    Text { text: "API Snippets:"; color: NovaTheme.inkMuted; font.pixelSize: 11 }
                    Repeater {
                        model: [
                            { label: "CPU %", code: "Math.round(SystemBridge.cpuPercent) + \"%\"" },
                            { label: "RAM MB", code: "SystemBridge.memUsedMb + \" MB\"" },
                            { label: "GlassSurface", code: "GlassSurface { implicitWidth: 160; implicitHeight: 60; radius: 14 }" },
                            { label: "Launch Cmd", code: "SystemBridge.launchDetached(\"nova-files\", [])" }
                        ]
                        delegate: NovaButton {
                            required property var modelData
                            implicitHeight: 24
                            text: "+ " + modelData.label
                            onClicked: editor.insert(editor.cursorPosition, modelData.code)
                        }
                    }
                }

                ScrollView {
                    Layout.fillWidth: true; Layout.fillHeight: true
                    TextArea {
                        id: editor
                        color: NovaTheme.ink
                        font.family: "JetBrains Mono"
                        font.pixelSize: 13
                        tabStopDistance: 28
                        placeholderText: "Select or create an extension on the left to start editing QML…"
                        placeholderTextColor: NovaTheme.inkMuted
                        background: Rectangle {
                            radius: 12
                            color: NovaTheme.elevated
                            border.color: NovaTheme.border
                        }
                    }
                }
            }

            // Right: Crash-Isolated Live Sandbox Preview & Diagnostics
            GlassSurface {
                Layout.preferredWidth: 300; Layout.fillHeight: true; Layout.margins: 8; radius: 14
                ColumnLayout {
                    anchors.fill: parent; anchors.margins: 12; spacing: 10
                    Text { text: "Crash-Isolated Live Sandbox"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                    Rectangle {
                        Layout.fillWidth: true; Layout.preferredHeight: 220; radius: 12
                        color: NovaTheme.hover; border.color: NovaTheme.border
                        ExtensionSlot {
                            id: previewSlot
                            anchors.centerIn: parent
                        }
                    }
                    Text {
                        text: previewSlot.error !== "" ? ("Sandbox Caught Error:\n" + previewSlot.error)
                                                       : (previewSlot.loaded ? "✓ Loaded cleanly inside ExtensionSlot sandbox" : "Save a visual slot extension to preview")
                        color: previewSlot.error !== "" ? "#f87171" : "#4ade80"
                        font.family: "JetBrains Mono"; font.pixelSize: 11
                        wrapMode: Text.WordWrap; Layout.fillWidth: true
                    }
                    Item { Layout.fillHeight: true }
                    Text {
                        text: "Available Slots:\n• topbar.pill\n• controlcenter.tile\n• desktop.widget\n• dock.applet\n• spotlight.command"
                        color: NovaTheme.inkMuted; font.pixelSize: 11; lineHeight: 1.3
                    }
                }
            }
        }

        // Bottom Status Bar
        Rectangle {
            Layout.fillWidth: true; height: 24; color: NovaTheme.elevated
            Text {
                anchors.verticalCenter: parent.verticalCenter; anchors.left: parent.left; anchors.leftMargin: 12
                text: win.statusMsg; color: NovaTheme.inkMuted; font.pixelSize: 11
            }
        }
    }

    // Scaffold New Extension Dialog
    Popup {
        id: newPopup
        anchors.centerIn: parent; width: 380; height: 240; modal: true
        background: GlassSurface { radius: 16; elevated: true }
        property string chosenSlot: "topbar.pill"
        ColumnLayout {
            anchors.fill: parent; anchors.margins: 14; spacing: 10
            Text { text: "Create New NOVA Extension"; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold }
            TextField {
                id: extName
                Layout.fillWidth: true; text: "My Vitals Pill"
                color: NovaTheme.ink
                background: Rectangle { radius: 8; color: NovaTheme.hover }
            }
            Flow {
                Layout.fillWidth: true; spacing: 6
                Repeater {
                    model: ["topbar.pill", "controlcenter.tile", "desktop.widget", "dock.applet", "spotlight.command"]
                    delegate: NovaButton {
                        required property string modelData
                        accent: newPopup.chosenSlot === modelData
                        text: modelData
                        onClicked: newPopup.chosenSlot = modelData
                    }
                }
            }
            Item { Layout.fillHeight: true }
            RowLayout {
                Item { Layout.fillWidth: true }
                NovaButton { text: "Cancel"; onClicked: newPopup.close() }
                NovaButton {
                    accent: true; text: "Create"
                    onClicked: {
                        var res = mgr.scaffold(newPopup.chosenSlot, extName.text)
                        if (res.ok) {
                            newPopup.close()
                            for (var i = 0; i < mgr.extensions.length; ++i)
                                if (mgr.extensions[i].id === res.id) win.openExtension(mgr.extensions[i])
                        } else {
                            win.statusMsg = res.error
                        }
                    }
                }
            }
        }
    }
}
