import QtQuick
import QtQuick.Window
import Nova.Core

Window {
    id: dock
    readonly property int baseSize: NovaTheme.dockIconSize
    width: Math.max(260, dockRow.implicitWidth + 24)
    height: baseSize + 36
    color: "transparent"
    title: "NOVA Dock"
    property ExtensionManager extMgr
    property DesktopEntryModel appModel
    property real hoverX: -1

    LayerSurface {
        window: dock
        layer: "top"
        anchors: ["bottom"]
        marginBottom: 8
        exclusiveZone: dock.baseSize + 22
        scope: "nova-dock"
    }

    property var resolvedApps: []

    function rebuildPinned() {
        if (!appModel) return
        var list = []
        var pins = NovaTheme.pinnedApps
        for (var i = 0; i < pins.length; ++i) {
            var found = appModel.entryById(pins[i])
            if (found && found.name) {
                list.push(found)
            } else {
                var raw = pins[i].split("|")[0]
                list.push({ id: raw, name: raw, icon: raw, exec: raw })
            }
        }
        resolvedApps = list
    }

    Component.onCompleted: rebuildPinned()
    Connections {
        target: NovaTheme
        function onChanged() { dock.rebuildPinned() }
    }

    GlassSurface {
        id: shelf
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: dockRow.implicitWidth + 20
        height: dock.baseSize + 16
        radius: 18
        backdrop: NovaTheme.wallpaper ? ("file://" + NovaTheme.wallpaper) : ""
        backdropRect: Qt.rect((Screen.width - width) / 2, Screen.height - height - 8, width, height)
        backdropSize: Qt.size(Screen.width > 0 ? Screen.width : 1440, Screen.height > 0 ? Screen.height : 900)
    }

    MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        acceptedButtons: Qt.NoButton
        onPositionChanged: (m) => dock.hoverX = m.x
        onExited: dock.hoverX = -1
    }

    Row {
        id: dockRow
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 8
        spacing: 8

        Repeater {
            model: dock.resolvedApps
            delegate: Item {
                id: slot
                required property var modelData
                readonly property real centerInDock: x + dockRow.x + width / 2
                readonly property real dist: dock.hoverX < 0 ? 999 : Math.abs(dock.hoverX - centerInDock)
                readonly property real mag: (NovaTheme.dockMagnify && dist < 110)
                                            ? (1.0 + 0.34 * Math.cos((dist / 110) * (Math.PI / 2)))
                                            : 1.0
                width: Math.round(dock.baseSize * mag)
                height: dock.baseSize
                Behavior on width { NumberAnimation { duration: 90 } }

                // Tooltip pill
                Rectangle {
                    visible: iconMa.containsMouse
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: -30
                    width: tipTxt.implicitWidth + 14
                    height: 22
                    radius: 7
                    color: NovaTheme.elevated
                    border.color: NovaTheme.border
                    Text {
                        id: tipTxt
                        anchors.centerIn: parent
                        text: slot.modelData.name
                        color: NovaTheme.ink
                        font.family: NovaTheme.fontFamily
                        font.pixelSize: 12
                    }
                }

                ThemedIcon {
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: 4
                    width: Math.round(dock.baseSize * slot.mag)
                    height: width
                    name: slot.modelData.icon || "application-x-executable"
                }

                // Running indicator dot
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    anchors.bottom: parent.bottom
                    width: 4; height: 4; radius: 2
                    color: NovaTheme.ink
                    visible: {
                        void(SystemBridge.runningApps)
                        return SystemBridge.isRunning(slot.modelData.exec || "")
                    }
                }

                MouseArea {
                    id: iconMa
                    anchors.fill: parent
                    hoverEnabled: true
                    onClicked: {
                        if (NovaTheme.soundsEnabled) SystemBridge.playSound("button-pressed")
                        if (dock.appModel) dock.appModel.launchExec(slot.modelData.exec)
                    }
                }
            }
        }

        // Dock Applet Extensions
        Repeater {
            model: dock.extMgr ? dock.extMgr.forSlot("dock.applet") : []
            delegate: ExtensionSlot {
                required property var modelData
                anchors.bottom: parent.bottom
                source: modelData.source || ""
            }
        }

        // Separator + Trash
        Rectangle {
            width: 1; height: dock.baseSize * 0.65
            anchors.verticalCenter: parent.verticalCenter
            color: NovaTheme.border
        }

        Item {
            width: dock.baseSize; height: dock.baseSize
            ThemedIcon {
                anchors.centerIn: parent
                width: dock.baseSize * 0.88
                height: width
                name: "user-trash"
            }
            MouseArea {
                anchors.fill: parent
                onClicked: SystemBridge.launchDetached("nova-files", ["--trash"])
            }
        }
    }
}
