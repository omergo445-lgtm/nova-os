import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import Nova.Core
import NovaFiles

Item {
    id: pane
    required property FileEngine engine
    property string currentPath: engine.homePath
    property string viewMode: "grid"   // home | grid | list | columns
    property bool showHidden: false
    property string sortBy: "name"
    property string tagFilter: ""
    property string filterText: ""
    property string selectedPath: ""
    property var items: []
    property string gitBadge: ""

    signal navigate(string path)
    signal stageRequested(string path)
    signal quickLookRequested(string path)

    function refresh() {
        var raw = engine.listDir(currentPath, showHidden, sortBy, tagFilter)
        if (filterText.trim() !== "") {
            var q = filterText.trim().toLowerCase()
            var filtered = []
            for (var i = 0; i < raw.length; ++i)
                if (raw[i].name.toLowerCase().indexOf(q) >= 0) filtered.push(raw[i])
            items = filtered
        } else {
            items = raw
        }
        gitBadge = (currentPath !== "trash://") ? engine.gitSummary(currentPath) : ""
    }

    onCurrentPathChanged: refresh()
    onShowHiddenChanged: refresh()
    onSortByChanged: refresh()
    onTagFilterChanged: refresh()
    onFilterTextChanged: refresh()
    Component.onCompleted: refresh()

    Connections {
        target: pane.engine
        function onFsChanged() { pane.refresh() }
    }

    function colorForTag(t) {
        if (t === "red") return "#ef4444"
        if (t === "orange") return "#f97316"
        if (t === "yellow") return "#eab308"
        if (t === "green") return "#22c55e"
        if (t === "blue") return "#3b82f6"
        if (t === "purple") return "#a855f7"
        return "transparent"
    }

    // 1. HOME VIEW (Windows 11 Quick Access + Starred + Visual Drive Capacity Cards)
    Flickable {
        visible: pane.viewMode === "home"
        anchors.fill: parent
        anchors.margins: 14
        contentHeight: homeCol.implicitHeight
        clip: true

        ColumnLayout {
            id: homeCol
            width: parent.width
            spacing: 16

            Text { text: "Quick Access"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold }
            Flow {
                Layout.fillWidth: true
                spacing: 10
                Repeater {
                    model: pane.engine.quickPlaces()
                    delegate: Rectangle {
                        required property var modelData
                        width: 150; height: 54; radius: 12
                        color: qaMa.containsMouse ? NovaTheme.active : NovaTheme.hover
                        border.color: NovaTheme.border
                        RowLayout {
                            anchors.fill: parent; anchors.margins: 10; spacing: 10
                            ThemedIcon { width: 26; height: 26; name: modelData.icon }
                            Text { Layout.fillWidth: true; text: modelData.name; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.DemiBold; elide: Text.ElideRight }
                        }
                        MouseArea {
                            id: qaMa; anchors.fill: parent; hoverEnabled: true
                            onClicked: { pane.viewMode = "grid"; pane.navigate(modelData.path) }
                        }
                    }
                }
            }

            Text { text: "Devices & Drives"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold }
            Flow {
                Layout.fillWidth: true
                spacing: 10
                Repeater {
                    model: pane.engine.drives()
                    delegate: Rectangle {
                        required property var modelData
                        width: 240; height: 78; radius: 12
                        color: drvMa.containsMouse ? NovaTheme.active : NovaTheme.hover
                        border.color: NovaTheme.border
                        ColumnLayout {
                            anchors.fill: parent; anchors.margins: 10; spacing: 5
                            RowLayout {
                                Layout.fillWidth: true
                                ThemedIcon { width: 22; height: 22; name: "drive-harddisk" }
                                Text { Layout.fillWidth: true; text: modelData.name + " (" + modelData.fs + ")"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.DemiBold; elide: Text.ElideRight }
                            }
                            Rectangle {
                                Layout.fillWidth: true; height: 7; radius: 3.5; color: NovaTheme.active
                                Rectangle {
                                    width: parent.width * modelData.ratio
                                    height: parent.height; radius: 3.5
                                    color: modelData.ratio > 0.88 ? "#ef4444" : NovaTheme.accent
                                }
                            }
                            Text { text: modelData.usedText; color: NovaTheme.inkMuted; font.pixelSize: 11 }
                        }
                        MouseArea {
                            id: drvMa; anchors.fill: parent; hoverEnabled: true
                            onClicked: { pane.viewMode = "grid"; pane.navigate(modelData.mountPoint) }
                        }
                    }
                }
            }

            Text { text: "Starred"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold }
            Flow {
                Layout.fillWidth: true
                spacing: 8
                Repeater {
                    model: pane.engine.starredItems()
                    delegate: NovaButton {
                        required property var modelData
                        text: "★ " + modelData.name
                        onClicked: {
                            if (modelData.isDir) { pane.viewMode = "grid"; pane.navigate(modelData.path) }
                            else pane.engine.openItem(modelData.path)
                        }
                    }
                }
            }
        }
    }

    // 2. GRID VIEW
    GridView {
        visible: pane.viewMode === "grid"
        anchors.fill: parent
        anchors.margins: 12
        cellWidth: 112
        cellHeight: 104
        clip: true
        model: pane.items
        delegate: Rectangle {
            required property var modelData
            width: 104; height: 96; radius: 12
            readonly property bool selected: pane.selectedPath === modelData.path
            color: selected ? Qt.alpha(NovaTheme.accent, 0.25) : (cellMa.containsMouse ? NovaTheme.hover : "transparent")
            border.color: selected ? NovaTheme.accent : "transparent"

            ColumnLayout {
                anchors.fill: parent; anchors.margins: 6; spacing: 4
                Item {
                    Layout.alignment: Qt.AlignHCenter
                    width: 44; height: 44
                    ThemedIcon {
                        anchors.fill: parent
                        name: modelData.isImage ? modelData.path : modelData.icon
                    }
                    Rectangle {
                        visible: (modelData.tag || "") !== ""
                        anchors.right: parent.right; anchors.bottom: parent.bottom
                        width: 10; height: 10; radius: 5
                        color: pane.colorForTag(modelData.tag)
                    }
                }
                Text {
                    Layout.fillWidth: true
                    text: modelData.name
                    color: NovaTheme.ink
                    font.pixelSize: 12
                    horizontalAlignment: Text.AlignHCenter
                    maximumLineCount: 2
                    wrapMode: Text.WrapAnywhere
                    elide: Text.ElideRight
                }
            }
            MouseArea {
                id: cellMa
                anchors.fill: parent
                hoverEnabled: true
                acceptedButtons: Qt.LeftButton | Qt.RightButton
                onClicked: (m) => {
                    pane.selectedPath = modelData.path
                    if (m.button === Qt.RightButton) ctxMenu.openFor(modelData)
                }
                onDoubleClicked: {
                    if (modelData.isTrash) return
                    if (modelData.isDir) pane.navigate(modelData.path)
                    else pane.engine.openItem(modelData.path)
                }
            }
        }
    }

    // 3. DETAILED SORTABLE LIST VIEW
    ListView {
        visible: pane.viewMode === "list"
        anchors.fill: parent
        anchors.margins: 10
        clip: true
        spacing: 2
        model: pane.items
        header: Rectangle {
            width: ListView.view ? ListView.view.width : 400
            height: 28; radius: 7; color: NovaTheme.hover
            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 10; anchors.rightMargin: 10
                NovaButton { flat: true; text: "Name"; onClicked: pane.sortBy = "name"; Layout.fillWidth: true }
                NovaButton { flat: true; text: "Size"; onClicked: pane.sortBy = "size"; Layout.preferredWidth: 90 }
                NovaButton { flat: true; text: "Modified"; onClicked: pane.sortBy = "modified"; Layout.preferredWidth: 140 }
            }
        }
        delegate: Rectangle {
            required property var modelData
            width: ListView.view.width
            height: 34; radius: 8
            readonly property bool selected: pane.selectedPath === modelData.path
            color: selected ? Qt.alpha(NovaTheme.accent, 0.24) : (lMa.containsMouse ? NovaTheme.hover : "transparent")
            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 10; anchors.rightMargin: 10; spacing: 8
                ThemedIcon { width: 20; height: 20; name: modelData.icon }
                Rectangle {
                    visible: (modelData.tag || "") !== ""
                    width: 8; height: 8; radius: 4; color: pane.colorForTag(modelData.tag)
                }
                Text { Layout.fillWidth: true; text: (modelData.starred ? "★ " : "") + modelData.name; color: NovaTheme.ink; font.pixelSize: 13; elide: Text.ElideRight }
                Text { Layout.preferredWidth: 90; text: modelData.sizeText; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                Text { Layout.preferredWidth: 140; text: modelData.modified; color: NovaTheme.inkMuted; font.pixelSize: 12 }
            }
            MouseArea {
                id: lMa; anchors.fill: parent; hoverEnabled: true
                acceptedButtons: Qt.LeftButton | Qt.RightButton
                onClicked: (m) => {
                    pane.selectedPath = modelData.path
                    if (m.button === Qt.RightButton) ctxMenu.openFor(modelData)
                }
                onDoubleClicked: {
                    if (modelData.isTrash) return
                    if (modelData.isDir) pane.navigate(modelData.path)
                    else pane.engine.openItem(modelData.path)
                }
            }
        }
    }

    // 4. 3-PANE MACOS MILLER COLUMNS VIEW
    RowLayout {
        visible: pane.viewMode === "columns"
        anchors.fill: parent
        anchors.margins: 8
        spacing: 6

        property string parentDir: pane.engine.parentPath(pane.currentPath)
        property string previewDir: (pane.selectedPath !== "" && pane.engine.isDirectory(pane.selectedPath)) ? pane.selectedPath : ""

        Repeater {
            model: [
                { dir: parent.parentDir, active: pane.currentPath },
                { dir: pane.currentPath, active: pane.selectedPath },
                { dir: parent.previewDir, active: "" }
            ]
            delegate: Rectangle {
                required property var modelData
                required property int index
                Layout.fillWidth: true
                Layout.fillHeight: true
                radius: 10
                color: NovaTheme.hover
                border.color: NovaTheme.border

                ListView {
                    anchors.fill: parent; anchors.margins: 4; clip: true; spacing: 2
                    model: modelData.dir !== "" ? pane.engine.listDir(modelData.dir, pane.showHidden) : []
                    delegate: Rectangle {
                        required property var modelData
                        width: ListView.view.width; height: 28; radius: 6
                        color: pane.selectedPath === modelData.path || pane.currentPath === modelData.path
                               ? Qt.alpha(NovaTheme.accent, 0.25) : "transparent"
                        RowLayout {
                            anchors.fill: parent; anchors.leftMargin: 8; anchors.rightMargin: 8; spacing: 6
                            ThemedIcon { width: 16; height: 16; name: modelData.icon }
                            Text { Layout.fillWidth: true; text: modelData.name; color: NovaTheme.ink; font.pixelSize: 12; elide: Text.ElideRight }
                            Text { visible: modelData.isDir; text: "›"; color: NovaTheme.inkMuted }
                        }
                        MouseArea {
                            anchors.fill: parent
                            onClicked: {
                                pane.selectedPath = modelData.path
                                if (index === 0 && modelData.isDir) pane.navigate(modelData.path)
                            }
                            onDoubleClicked: {
                                if (modelData.isDir) pane.navigate(modelData.path)
                                else pane.engine.openItem(modelData.path)
                            }
                        }
                    }
                }
            }
        }
    }

    // Context Menu
    Menu {
        id: ctxMenu
        property var target: ({})
        function openFor(item) { target = item; popup() }

        MenuItem {
            text: ctxMenu.target.isTrash ? "Restore Item" : "Open"
            onTriggered: {
                if (ctxMenu.target.isTrash) pane.engine.restoreTrashItem(ctxMenu.target.trashName)
                else if (ctxMenu.target.isDir) pane.navigate(ctxMenu.target.path)
                else pane.engine.openItem(ctxMenu.target.path)
            }
        }
        MenuItem {
            text: "Quick Look (Space)"
            onTriggered: pane.quickLookRequested(ctxMenu.target.path)
        }
        MenuItem {
            text: ctxMenu.target.starred ? "Remove Star" : "Add to Starred"
            onTriggered: pane.engine.toggleStar(ctxMenu.target.path)
        }
        MenuItem {
            text: "Add to Staging Shelf"
            onTriggered: pane.stageRequested(ctxMenu.target.path)
        }
        MenuItem {
            visible: ctxMenu.target.isArchive || false
            text: "Extract Archive Here"
            onTriggered: pane.engine.extractArchive(ctxMenu.target.path, pane.currentPath)
        }
        MenuItem {
            text: "Compress to .tar.zst"
            onTriggered: pane.engine.compressToArchive([ctxMenu.target.path], ctxMenu.target.path + ".tar.zst")
        }
        MenuItem {
            text: "Tag: Blue"
            onTriggered: pane.engine.setColorTag(ctxMenu.target.path, "blue")
        }
        MenuItem {
            text: "Tag: Clear"
            onTriggered: pane.engine.setColorTag(ctxMenu.target.path, "")
        }
        MenuItem {
            text: "Move to Trash"
            onTriggered: pane.engine.trashItems([ctxMenu.target.path])
        }
    }
}
