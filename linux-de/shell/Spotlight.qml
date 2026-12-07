import QtCore
import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core

Window {
    id: spot
    property bool open: false
    property DesktopEntryModel appModel
    property ExtensionManager extMgr
    visible: open
    width: 620
    height: 430
    color: "transparent"
    title: "NOVA Spotlight"

    LayerSurface {
        id: ls
        window: spot
        layer: "overlay"
        keyboard: "exclusive"
        scope: "nova-spotlight"
    }

    FileSearch {
        id: fileSearch
        onResultsReady: (res) => { spot.fileResults = res; spot.rebuildCombined() }
    }

    property var fileResults: []
    property var combined: []
    property int currentIdx: 0
    property string mathAnswer: ""

    onOpenChanged: {
        if (open) {
            ls.apply()
            queryField.text = ""
            fileResults = []
            mathAnswer = ""
            rebuildCombined()
            queryField.forceActiveFocus()
        }
    }

    function rebuildCombined() {
        var q = queryField.text.trim()
        mathAnswer = MathEval.evaluate(q)
        var out = []
        if (appModel) {
            var apps = appModel.search(q, 8)
            for (var i = 0; i < apps.length; ++i)
                out.push({ kind: "app", title: apps[i].name, sub: apps[i].comment || "Application", icon: apps[i].icon, exec: apps[i].exec })
        }
        if (extMgr && q.length > 0) {
            var cmds = extMgr.spotlightCommands()
            for (var c = 0; c < cmds.length; ++c)
                if (cmds[c].title.toLowerCase().indexOf(q.toLowerCase()) >= 0)
                    out.push({ kind: "cmd", title: cmds[c].title, sub: "Extension • " + cmds[c].extension, icon: "system-run", exec: cmds[c].exec })
        }
        for (var f = 0; f < fileResults.length; ++f)
            out.push({ kind: "file", title: fileResults[f].name, sub: fileResults[f].path,
                       icon: fileResults[f].isDir ? "folder" : "text-x-generic", path: fileResults[f].path })
        combined = out
        currentIdx = 0
    }

    function activateRow(idx) {
        if (idx < 0 || idx >= combined.length) return
        var item = combined[idx]
        spot.open = false
        if (item.kind === "file")
            SystemBridge.launchDetached("nova-files", [item.path])
        else if (appModel)
            appModel.launchExec(item.exec)
    }

    GlassSurface {
        anchors.fill: parent
        radius: 18
        elevated: true

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 12
            spacing: 8

            TextField {
                id: queryField
                Layout.fillWidth: true
                implicitHeight: 42
                placeholderText: "Search applications, files, or calculate (e.g. 128 * 4, 72f to c)…"
                placeholderTextColor: NovaTheme.inkMuted
                color: NovaTheme.ink
                font.family: NovaTheme.fontFamily
                font.pixelSize: 15
                leftPadding: 14
                background: Rectangle {
                    radius: 11
                    color: NovaTheme.hover
                    border.color: NovaTheme.accent
                    border.width: 1
                }
                onTextChanged: {
                    spot.rebuildCombined()
                    if (text.trim().length >= 2) {
                        var home = StandardPaths.writableLocation(StandardPaths.HomeLocation).toString().replace("file://", "")
                        fileSearch.search(home || "/home", text.trim(), 12)
                    }
                }
                Keys.onEscapePressed: spot.open = false
                Keys.onDownPressed: if (spot.combined.length > 0) spot.currentIdx = (spot.currentIdx + 1) % spot.combined.length
                Keys.onUpPressed: if (spot.combined.length > 0) spot.currentIdx = (spot.currentIdx - 1 + spot.combined.length) % spot.combined.length
                Keys.onReturnPressed: spot.activateRow(spot.currentIdx)
            }

            // Instant Math / Unit Result Card
            Rectangle {
                visible: spot.mathAnswer !== ""
                Layout.fillWidth: true
                implicitHeight: 52
                radius: 12
                color: Qt.alpha(NovaTheme.accent, 0.22)
                border.color: NovaTheme.accent
                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 12
                    Text {
                        text: "= " + spot.mathAnswer
                        color: NovaTheme.ink
                        font.family: NovaTheme.fontFamily
                        font.pixelSize: 20
                        font.weight: Font.Bold
                    }
                    Item { Layout.fillWidth: true }
                    Text { text: "Instant Calculation"; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                }
            }

            ListView {
                Layout.fillWidth: true
                Layout.fillHeight: true
                clip: true
                spacing: 3
                model: spot.combined
                delegate: Rectangle {
                    required property var modelData
                    required property int index
                    width: ListView.view.width
                    height: 44
                    radius: 10
                    color: index === spot.currentIdx ? NovaTheme.active : (rowMa.containsMouse ? NovaTheme.hover : "transparent")
                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: 10
                        anchors.rightMargin: 10
                        spacing: 10
                        ThemedIcon { width: 26; height: 26; name: modelData.icon || "application-x-executable" }
                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 1
                            Text {
                                Layout.fillWidth: true
                                text: modelData.title
                                color: NovaTheme.ink
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                elide: Text.ElideRight
                            }
                            Text {
                                Layout.fillWidth: true
                                text: modelData.sub
                                color: NovaTheme.inkMuted
                                font.pixelSize: 11
                                elide: Text.ElideMiddle
                            }
                        }
                    }
                    MouseArea {
                        id: rowMa
                        anchors.fill: parent
                        hoverEnabled: true
                        onEntered: spot.currentIdx = index
                        onClicked: spot.activateRow(index)
                    }
                }
            }
        }
    }
}
