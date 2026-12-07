import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaShell

Window {
    id: drawer
    property bool open: false
    visible: open || NotificationServer.popups.length > 0
    width: 348
    height: open ? 520 : Math.min(360, NotificationServer.popups.length * 86 + 16)
    color: "transparent"
    title: "NOVA Notifications"

    LayerSurface {
        id: ls
        window: drawer
        layer: "overlay"
        anchors: ["top", "right"]
        marginTop: 34
        marginRight: 10
        scope: "nova-notifications"
    }

    onOpenChanged: if (visible) ls.apply()

    GlassSurface {
        anchors.fill: parent
        radius: 18
        elevated: true

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 12
            spacing: 8

            RowLayout {
                visible: drawer.open
                Layout.fillWidth: true
                Text {
                    text: "Notifications"
                    color: NovaTheme.ink
                    font.pixelSize: 14
                    font.weight: Font.Bold
                }
                Item { Layout.fillWidth: true }
                NovaButton {
                    flat: true
                    text: "Clear"
                    onClicked: NotificationServer.clearAll()
                }
            }

            ListView {
                Layout.fillWidth: true
                Layout.fillHeight: true
                clip: true
                spacing: 6
                model: drawer.open ? NotificationServer.history : NotificationServer.popups
                delegate: Rectangle {
                    required property var modelData
                    width: ListView.view.width
                    height: 74
                    radius: 12
                    color: NovaTheme.hover
                    border.color: NovaTheme.border
                    ColumnLayout {
                        anchors.fill: parent
                        anchors.margins: 10
                        spacing: 3
                        RowLayout {
                            Layout.fillWidth: true
                            Text {
                                Layout.fillWidth: true
                                text: modelData.summary || modelData.app
                                color: NovaTheme.ink
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                elide: Text.ElideRight
                            }
                            Text { text: modelData.time || ""; color: NovaTheme.inkMuted; font.pixelSize: 11 }
                            NovaButton {
                                flat: true
                                implicitWidth: 24; implicitHeight: 22
                                text: "×"
                                onClicked: NotificationServer.dismiss(modelData.id)
                            }
                        }
                        Text {
                            Layout.fillWidth: true
                            text: modelData.body || ""
                            color: NovaTheme.inkMuted
                            font.pixelSize: 12
                            wrapMode: Text.WordWrap
                            maximumLineCount: 2
                            elide: Text.ElideRight
                        }
                    }
                }
            }

            Text {
                visible: drawer.open && NotificationServer.history.length === 0
                Layout.alignment: Qt.AlignCenter
                text: "No notifications"
                color: NovaTheme.inkMuted
                font.pixelSize: 12
            }
        }
    }
}
