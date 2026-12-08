import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaFiles

Window {
    id: win
    visible: true
    width: 1080
    height: 680
    title: "Nova Files"
    color: NovaTheme.surface

    FileEngine { id: engine }

    property var tabs: [{ title: "Home", path: engine.homePath }]
    property int activeTab: 0
    property bool dualPane: false
    property bool showTerminal: false
    property bool showDetails: false
    property bool showShelf: false
    property bool editingPath: false
    property var stagedFiles: []
    property string terminalOutput: ""
    property string quickLookPath: ""
    property string sha256Cache: ""

    Component.onCompleted: {
        var args = Qt.application.arguments
        for (var i = 1; i < args.length; ++i) {
            if (args[i] === "--trash") {
                setTabPath("trash://")
                leftPane.viewMode = "list"
            } else if (!args[i].startsWith("-")) {
                setTabPath(args[i])
            }
        }
    }

    function setTabPath(p) {
        var copy = tabs.slice()
        var label = p === "trash://" ? "Trash" : (p === "/" ? "/" : p.split("/").pop())
        copy[activeTab] = { title: label || "Home", path: p }
        tabs = copy
        leftPane.currentPath = p
        editingPath = false
    }

    function addTab(p) {
        var target = p || leftPane.currentPath
        var copy = tabs.slice()
        var label = target === "/" ? "/" : target.split("/").pop()
        copy.push({ title: label || "Home", path: target })
        tabs = copy
        activeTab = copy.length - 1
        leftPane.currentPath = target
    }

    function closeTab(idx) {
        if (tabs.length <= 1) return
        var copy = tabs.slice()
        copy.splice(idx, 1)
        tabs = copy
        activeTab = Math.min(activeTab, copy.length - 1)
        leftPane.currentPath = tabs[activeTab].path
    }

    // Keyboard Shortcuts (GNOME + Windows 11 + Dolphin + Finder best-of)
    Shortcut { sequence: "Ctrl+T"; onActivated: win.addTab(engine.homePath) }
    Shortcut { sequence: "Ctrl+W"; onActivated: win.closeTab(win.activeTab) }
    Shortcut { sequence: "Ctrl+L"; onActivated: { win.editingPath = true; pathInput.text = leftPane.currentPath; pathInput.forceActiveFocus() } }
    Shortcut { sequence: "F3"; onActivated: win.dualPane = !win.dualPane }
    Shortcut { sequence: "F4"; onActivated: win.showTerminal = !win.showTerminal }
    Shortcut { sequence: "Ctrl+Z"; onActivated: engine.undo() }
    Shortcut { sequence: "Ctrl+Y"; onActivated: engine.redo() }
    Shortcut { sequence: "Ctrl+V"; onActivated: engine.pasteClipboardToDir(leftPane.currentPath) }
    Shortcut { sequence: "Ctrl+H"; onActivated: leftPane.showHidden = !leftPane.showHidden }
    Shortcut { sequence: "Ctrl+Shift+N"; onActivated: newFolderPopup.open() }
    Shortcut { sequence: "Space"; onActivated: if (leftPane.selectedPath !== "") win.quickLookPath = leftPane.selectedPath }
    Shortcut { sequence: "Delete"; onActivated: if (leftPane.selectedPath !== "") engine.trashItems([leftPane.selectedPath]) }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        // 1. Windows 11-style Folder Tabs Bar + GNOME Minimal Top Strip
        Rectangle {
            Layout.fillWidth: true
            height: 36
            color: NovaTheme.elevated

            RowLayout {
                anchors.fill: parent
                anchors.leftMargin: 10
                anchors.rightMargin: 10
                spacing: 6

                Repeater {
                    model: win.tabs
                    delegate: Rectangle {
                        required property var modelData
                        required property int index
                        height: 28
                        width: Math.min(180, tabLbl.implicitWidth + 36)
                        radius: 8
                        color: index === win.activeTab ? NovaTheme.active : NovaTheme.hover
                        RowLayout {
                            anchors.fill: parent; anchors.leftMargin: 10; anchors.rightMargin: 6; spacing: 4
                            Text {
                                id: tabLbl
                                Layout.fillWidth: true
                                text: modelData.title
                                color: NovaTheme.ink; font.pixelSize: 12; font.weight: Font.Medium
                                elide: Text.ElideRight
                            }
                            Text {
                                visible: win.tabs.length > 1
                                text: "×"; color: NovaTheme.inkMuted; font.pixelSize: 13
                                MouseArea { anchors.fill: parent; onClicked: win.closeTab(index) }
                            }
                        }
                        MouseArea {
                            anchors.fill: parent; z: -1
                            onClicked: { win.activeTab = index; leftPane.currentPath = modelData.path }
                        }
                    }
                }

                NovaButton { flat: true; implicitWidth: 28; text: "+"; onClicked: win.addTab(leftPane.currentPath) }
                Item { Layout.fillWidth: true }
                Text {
                    visible: leftPane.gitBadge !== ""
                    text: leftPane.gitBadge
                    color: NovaTheme.accent
                    font.pixelSize: 12; font.weight: Font.DemiBold
                }
            }
        }

        // 2. Unified GNOME-Clean Navigation & Action Headerbar
        Rectangle {
            Layout.fillWidth: true
            height: 44
            color: NovaTheme.elevated
            border.color: NovaTheme.border

            RowLayout {
                anchors.fill: parent
                anchors.leftMargin: 10
                anchors.rightMargin: 10
                spacing: 6

                NovaButton {
                    text: "↑"
                    onClicked: win.setTabPath(engine.parentPath(leftPane.currentPath))
                }
                NovaButton {
                    enabled: engine.canUndo
                    text: "Undo"
                    onClicked: engine.undo()
                }

                // Breadcrumbs OR Editable Omnibar (Ctrl+L)
                Rectangle {
                    Layout.fillWidth: true
                    height: 30
                    radius: 8
                    color: NovaTheme.hover
                    border.color: win.editingPath ? NovaTheme.accent : NovaTheme.border

                    Row {
                        visible: !win.editingPath
                        anchors.verticalCenter: parent.verticalCenter
                        anchors.left: parent.left
                        anchors.leftMargin: 8
                        spacing: 3
                        Repeater {
                            model: engine.breadcrumbs(leftPane.currentPath)
                            delegate: NovaButton {
                                required property var modelData
                                flat: true
                                implicitHeight: 24
                                text: modelData.name
                                onClicked: win.setTabPath(modelData.path)
                            }
                        }
                    }
                    MouseArea {
                        visible: !win.editingPath
                        anchors.right: parent.right
                        anchors.top: parent.top
                        anchors.bottom: parent.bottom
                        width: 80
                        onClicked: { win.editingPath = true; pathInput.text = leftPane.currentPath; pathInput.forceActiveFocus() }
                    }
                    TextField {
                        id: pathInput
                        visible: win.editingPath
                        anchors.fill: parent
                        leftPadding: 10
                        color: NovaTheme.ink
                        font.pixelSize: 13
                        background: Item {}
                        Keys.onEscapePressed: win.editingPath = false
                        onAccepted: if (engine.isDirectory(text)) win.setTabPath(text)
                    }
                }

                // View Switcher (Home | Grid | List | Columns)
                Repeater {
                    model: ["home", "grid", "list", "columns"]
                    delegate: NovaButton {
                        required property string modelData
                        accent: leftPane.viewMode === modelData
                        text: modelData.charAt(0).toUpperCase() + modelData.slice(1)
                        onClicked: leftPane.viewMode = modelData
                    }
                }

                NovaButton { accent: win.dualPane; text: "Split (F3)"; onClicked: win.dualPane = !win.dualPane }
                NovaButton { accent: win.showTerminal; text: "Term (F4)"; onClicked: win.showTerminal = !win.showTerminal }
                NovaButton { accent: win.showShelf; text: "Shelf (" + win.stagedFiles.length + ")"; onClicked: win.showShelf = !win.showShelf }
                NovaButton { accent: win.showDetails; text: "Info"; onClicked: { win.showDetails = !win.showDetails; win.sha256Cache = "" } }
                NovaButton { text: "+ Folder"; onClicked: newFolderPopup.open() }
                NovaButton { text: "Batch"; onClicked: batchPopup.open() }

                TextField {
                    implicitWidth: 140; implicitHeight: 30
                    placeholderText: "Filter…"
                    placeholderTextColor: NovaTheme.inkMuted
                    color: NovaTheme.ink; font.pixelSize: 12; leftPadding: 8
                    background: Rectangle { radius: 8; color: NovaTheme.hover }
                    onTextChanged: leftPane.filterText = text
                }
            }
        }

        // 3. Main Workspace: Floating Liquid Glass Sidebar + Explorer Pane(s) + Shelf/Details
        RowLayout {
            Layout.fillWidth: true
            Layout.fillHeight: true
            spacing: 0

            // Floating Liquid Glass Sidebar
            GlassSurface {
                Layout.preferredWidth: 196
                Layout.fillHeight: true
                Layout.margins: 8
                radius: 14

                ColumnLayout {
                    anchors.fill: parent
                    anchors.margins: 10
                    spacing: 4

                    Text { text: "Places"; color: NovaTheme.inkMuted; font.pixelSize: 11; font.weight: Font.Bold }
                    NovaButton {
                        Layout.fillWidth: true; flat: true; text: "Home Overview"
                        onClicked: leftPane.viewMode = "home"
                    }
                    Repeater {
                        model: engine.quickPlaces()
                        delegate: NovaButton {
                            required property var modelData
                            Layout.fillWidth: true
                            flat: leftPane.currentPath !== modelData.path
                            text: modelData.name
                            onClicked: { if (leftPane.viewMode === "home") leftPane.viewMode = "grid"; win.setTabPath(modelData.path) }
                        }
                    }

                    NovaButton {
                        Layout.fillWidth: true; flat: leftPane.currentPath !== "trash://"
                        text: "Trash"
                        onClicked: { leftPane.viewMode = "list"; win.setTabPath("trash://") }
                    }

                    Item { Layout.fillHeight: true }

                    Text { text: "Tags"; color: NovaTheme.inkMuted; font.pixelSize: 11; font.weight: Font.Bold }
                    Row {
                        spacing: 6
                        Repeater {
                            model: [
                                { id: "", c: "#64748b" }, { id: "red", c: "#ef4444" },
                                { id: "orange", c: "#f97316" }, { id: "green", c: "#22c55e" },
                                { id: "blue", c: "#3b82f6" }, { id: "purple", c: "#a855f7" }
                            ]
                            delegate: Rectangle {
                                required property var modelData
                                width: 16; height: 16; radius: 8; color: modelData.c
                                border.color: leftPane.tagFilter === modelData.id ? "white" : "transparent"
                                border.width: 2
                                MouseArea { anchors.fill: parent; onClicked: leftPane.tagFilter = modelData.id }
                            }
                        }
                    }

                    NovaButton {
                        Layout.fillWidth: true
                        text: "Open in Ghostty"
                        onClicked: engine.openInTerminal(leftPane.currentPath)
                    }
                    NovaButton {
                        Layout.fillWidth: true
                        text: "Open in Zed"
                        onClicked: engine.openInEditor(leftPane.currentPath)
                    }
                }
            }

            // Primary Explorer Pane
            ExplorerPane {
                id: leftPane
                Layout.fillWidth: true
                Layout.fillHeight: true
                engine: engine
                onNavigate: (p) => win.setTabPath(p)
                onQuickLookRequested: (p) => win.quickLookPath = p
                onStageRequested: (p) => {
                    if (win.stagedFiles.indexOf(p) < 0) {
                        var c = win.stagedFiles.slice(); c.push(p); win.stagedFiles = c
                    }
                    win.showShelf = true
                }
            }

            // Secondary Split Pane (F3 Dual-Pane)
            Rectangle { visible: win.dualPane; width: 1; Layout.fillHeight: true; color: NovaTheme.border }
            ExplorerPane {
                id: rightPane
                visible: win.dualPane
                Layout.fillWidth: true
                Layout.fillHeight: true
                engine: engine
                currentPath: engine.homePath
                onNavigate: (p) => rightPane.currentPath = p
                onQuickLookRequested: (p) => win.quickLookPath = p
                onStageRequested: (p) => leftPane.stageRequested(p)
            }

            // Collapsible Magnetic Staging Shelf
            GlassSurface {
                visible: win.showShelf
                Layout.preferredWidth: 230
                Layout.fillHeight: true
                Layout.margins: 8
                radius: 14

                ColumnLayout {
                    anchors.fill: parent; anchors.margins: 10; spacing: 6
                    Text { text: "Staging Shelf"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                    Text {
                        text: "Collect items across folders, then move or copy them here in one click."
                        color: NovaTheme.inkMuted; font.pixelSize: 11; wrapMode: Text.WordWrap; Layout.fillWidth: true
                    }
                    ListView {
                        Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 4
                        model: win.stagedFiles
                        delegate: Rectangle {
                            required property string modelData
                            required property int index
                            width: ListView.view.width; height: 30; radius: 7; color: NovaTheme.hover
                            RowLayout {
                                anchors.fill: parent; anchors.margins: 6
                                Text { Layout.fillWidth: true; text: modelData.split("/").pop(); color: NovaTheme.ink; font.pixelSize: 12; elide: Text.ElideMiddle }
                                Text {
                                    text: "×"; color: NovaTheme.inkMuted
                                    MouseArea {
                                        anchors.fill: parent
                                        onClicked: { var c = win.stagedFiles.slice(); c.splice(index, 1); win.stagedFiles = c }
                                    }
                                }
                            }
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        NovaButton {
                            Layout.fillWidth: true; accent: true; text: "Move Here"
                            onClicked: { engine.moveItems(win.stagedFiles, leftPane.currentPath); win.stagedFiles = [] }
                        }
                        NovaButton {
                            Layout.fillWidth: true; text: "Copy Here"
                            onClicked: { engine.copyItems(win.stagedFiles, leftPane.currentPath); win.stagedFiles = [] }
                        }
                    }
                }
            }

            // Right-Side Details, Permissions & SHA-256 Checksum Inspector
            GlassSurface {
                id: detailsPanel
                visible: win.showDetails && leftPane.selectedPath !== ""
                Layout.preferredWidth: 250
                Layout.fillHeight: true
                Layout.margins: 8
                radius: 14

                property var info: leftPane.selectedPath !== "" ? engine.fileDetails(leftPane.selectedPath) : ({})

                ColumnLayout {
                    anchors.fill: parent; anchors.margins: 12; spacing: 8
                    Text { text: detailsPanel.info.name || ""; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold; wrapMode: Text.WrapAnywhere; Layout.fillWidth: true }
                    Text { text: "Type: " + (detailsPanel.info.mime || ""); color: NovaTheme.inkMuted; font.pixelSize: 12 }
                    Text { text: "Size: " + (detailsPanel.info.sizeText || ""); color: NovaTheme.inkMuted; font.pixelSize: 12 }
                    Text { text: "Permissions: " + (detailsPanel.info.permissions || ""); color: NovaTheme.inkMuted; font.pixelSize: 12 }
                    Text { text: "Modified: " + (detailsPanel.info.modified || ""); color: NovaTheme.inkMuted; font.pixelSize: 12 }

                    RowLayout {
                        visible: !(detailsPanel.info.isDir || false)
                        Text { text: "Executable"; color: NovaTheme.ink; font.pixelSize: 12 }
                        NovaSwitch {
                            checked: detailsPanel.info.executable || false
                            onToggled: engine.setExecutable(leftPane.selectedPath, checked)
                        }
                    }

                    NovaButton {
                        visible: !(detailsPanel.info.isDir || false)
                        Layout.fillWidth: true
                        text: "Compute SHA-256"
                        onClicked: win.sha256Cache = engine.computeSha256(leftPane.selectedPath)
                    }
                    Text {
                        visible: win.sha256Cache !== ""
                        Layout.fillWidth: true
                        text: "SHA-256:\n" + win.sha256Cache
                        color: NovaTheme.inkMuted
                        font.family: "JetBrains Mono"
                        font.pixelSize: 10
                        wrapMode: Text.WrapAnywhere
                    }
                    Item { Layout.fillHeight: true }
                }
            }
        }

        // 4. F4 Synced Embedded Terminal / fish Command Drawer
        Rectangle {
            visible: win.showTerminal
            Layout.fillWidth: true
            height: 150
            color: "#0d1117"
            border.color: NovaTheme.border

            ColumnLayout {
                anchors.fill: parent; anchors.margins: 8; spacing: 6
                ScrollView {
                    Layout.fillWidth: true; Layout.fillHeight: true
                    TextArea {
                        readOnly: true
                        text: win.terminalOutput || ("Synced shell ready in " + leftPane.currentPath)
                        color: "#cbd5e1"
                        font.family: "JetBrains Mono"
                        font.pixelSize: 12
                        background: Item {}
                    }
                }
                RowLayout {
                    Layout.fillWidth: true
                    Text { text: leftPane.currentPath + " ❯"; color: "#38bdf8"; font.family: "JetBrains Mono"; font.pixelSize: 12 }
                    TextField {
                        id: cmdField
                        Layout.fillWidth: true
                        color: "white"; font.family: "JetBrains Mono"; font.pixelSize: 12
                        placeholderText: "Run fish/sh command in current folder…"
                        placeholderTextColor: "#64748b"
                        background: Rectangle { radius: 6; color: "#161b22" }
                        onAccepted: {
                            win.terminalOutput += "\n❯ " + text + "\n" + engine.runShellCommand(leftPane.currentPath, text)
                            text = ""
                            leftPane.refresh()
                        }
                    }
                }
            }
        }

        // 5. Status Bar
        Rectangle {
            Layout.fillWidth: true
            height: 24
            color: NovaTheme.elevated
            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 12; anchors.rightMargin: 12
                Text { text: leftPane.items.length + " items"; color: NovaTheme.inkMuted; font.pixelSize: 11 }
                Item { Layout.fillWidth: true }
                NovaButton {
                    visible: leftPane.currentPath === "trash://" && leftPane.items.length > 0
                    danger: true; flat: true; implicitHeight: 20
                    text: "Empty Trash"
                    onClicked: engine.emptyTrash()
                }
            }
        }
    }

    // New Folder Dialog
    Popup {
        id: newFolderPopup
        anchors.centerIn: parent
        width: 320; height: 130; modal: true
        background: GlassSurface { radius: 14; elevated: true }
        ColumnLayout {
            anchors.fill: parent; anchors.margins: 12
            Text { text: "New Folder"; color: NovaTheme.ink; font.weight: Font.Bold }
            TextField {
                id: nfName
                Layout.fillWidth: true; text: "New Folder"
                color: NovaTheme.ink
                background: Rectangle { radius: 8; color: NovaTheme.hover }
                onAccepted: { engine.createFolder(leftPane.currentPath, text); newFolderPopup.close() }
            }
            RowLayout {
                Item { Layout.fillWidth: true }
                NovaButton { text: "Cancel"; onClicked: newFolderPopup.close() }
                NovaButton { accent: true; text: "Create"; onClicked: { engine.createFolder(leftPane.currentPath, nfName.text); newFolderPopup.close() } }
            }
        }
    }

    // Batch Rename Modal
    Popup {
        id: batchPopup
        anchors.centerIn: parent
        width: 440; height: 260; modal: true
        background: GlassSurface { radius: 16; elevated: true }
        ColumnLayout {
            anchors.fill: parent; anchors.margins: 14; spacing: 8
            Text { text: "Batch Rename Current Folder Items"; color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold }
            TextField {
                id: batchPattern
                Layout.fillWidth: true; placeholderText: "Numbered pattern (e.g. Photo-###) or leave blank for Find/Replace"
                placeholderTextColor: NovaTheme.inkMuted; color: NovaTheme.ink
                background: Rectangle { radius: 8; color: NovaTheme.hover }
            }
            RowLayout {
                TextField { id: batchFind; Layout.fillWidth: true; placeholderText: "Find text…"; placeholderTextColor: NovaTheme.inkMuted; color: NovaTheme.ink; background: Rectangle { radius: 8; color: NovaTheme.hover } }
                TextField { id: batchRepl; Layout.fillWidth: true; placeholderText: "Replace with…"; placeholderTextColor: NovaTheme.inkMuted; color: NovaTheme.ink; background: Rectangle { radius: 8; color: NovaTheme.hover } }
            }
            Item { Layout.fillHeight: true }
            RowLayout {
                Item { Layout.fillWidth: true }
                NovaButton { text: "Cancel"; onClicked: batchPopup.close() }
                NovaButton {
                    accent: true; text: "Rename All"
                    onClicked: {
                        var paths = []
                        for (var i = 0; i < leftPane.items.length; ++i) paths.push(leftPane.items[i].path)
                        engine.applyBatchRename(paths, batchPattern.text, batchFind.text, batchRepl.text)
                        batchPopup.close()
                    }
                }
            }
        }
    }

    // Spacebar Quick Look Overlay
    Popup {
        visible: win.quickLookPath !== ""
        anchors.centerIn: parent
        width: 640; height: 440; modal: true
        onClosed: win.quickLookPath = ""
        background: GlassSurface { radius: 18; elevated: true }
        ColumnLayout {
            anchors.fill: parent; anchors.margins: 14; spacing: 8
            RowLayout {
                Layout.fillWidth: true
                Text { Layout.fillWidth: true; text: win.quickLookPath.split("/").pop(); color: NovaTheme.ink; font.pixelSize: 14; font.weight: Font.Bold; elide: Text.ElideRight }
                NovaButton { accent: true; text: "Open"; onClicked: { engine.openItem(win.quickLookPath); win.quickLookPath = "" } }
                NovaButton { text: "Close"; onClicked: win.quickLookPath = "" }
            }
            Image {
                visible: /\.(png|jpg|jpeg|svg|webp|gif)$/i.test(win.quickLookPath)
                Layout.fillWidth: true; Layout.fillHeight: true
                source: visible ? ("file://" + win.quickLookPath) : ""
                fillMode: Image.PreserveAspectFit
            }
            ScrollView {
                visible: !/\.(png|jpg|jpeg|svg|webp|gif)$/i.test(win.quickLookPath)
                Layout.fillWidth: true; Layout.fillHeight: true
                TextArea {
                    readOnly: true
                    text: win.quickLookPath !== "" ? engine.readTextPreview(win.quickLookPath) : ""
                    color: NovaTheme.ink
                    font.family: "JetBrains Mono"; font.pixelSize: 12
                    background: Rectangle { radius: 10; color: NovaTheme.hover }
                }
            }
        }
    }
}
