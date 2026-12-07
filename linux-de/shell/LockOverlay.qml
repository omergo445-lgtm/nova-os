import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaShell

Window {
    id: lock
    property bool locked: false
    visible: locked
    width: Screen.width > 0 ? Screen.width : 1440
    height: Screen.height > 0 ? Screen.height : 900
    color: "#090d16"
    title: "NOVA Lock Screen"

    property string errorMsg: ""

    LayerSurface {
        id: ls
        window: lock
        layer: "overlay"
        anchors: ["top", "bottom", "left", "right"]
        exclusiveZone: -1
        keyboard: "exclusive"
        scope: "nova-lock"
    }

    onLockedChanged: {
        if (locked) {
            ls.apply()
            pwField.text = ""
            errorMsg = ""
            pwField.forceActiveFocus()
        }
    }

    Connections {
        target: PamAuth
        function onResult(ok) {
            if (ok) {
                if (NovaTheme.soundsEnabled) SystemBridge.playSound("device-added")
                lock.locked = false
            } else {
                lock.errorMsg = "Incorrect password"
                pwField.text = ""
            }
        }
    }

    Image {
        anchors.fill: parent
        source: NovaTheme.wallpaper ? ("file://" + NovaTheme.wallpaper) : ""
        fillMode: Image.PreserveAspectCrop
    }
    Rectangle { anchors.fill: parent; color: Qt.rgba(0, 0, 0, 0.35) }

    ColumnLayout {
        anchors.centerIn: parent
        spacing: 14

        Text {
            Layout.alignment: Qt.AlignHCenter
            text: Qt.formatDateTime(new Date(), "dddd, MMMM d")
            color: "#e2e8f0"
            font.family: NovaTheme.fontFamily
            font.pixelSize: 20
            font.weight: Font.Medium
        }
        Text {
            Layout.alignment: Qt.AlignHCenter
            text: Qt.formatDateTime(new Date(), "HH:mm")
            color: "white"
            font.family: NovaTheme.fontFamily
            font.pixelSize: 108
            font.weight: Font.Bold
        }

        Item { height: 48 }

        Text {
            Layout.alignment: Qt.AlignHCenter
            text: PamAuth.userName
            color: "white"
            font.pixelSize: 15
            font.weight: Font.DemiBold
        }

        RowLayout {
            Layout.alignment: Qt.AlignHCenter
            spacing: 8
            TextField {
                id: pwField
                implicitWidth: 230
                implicitHeight: 38
                echoMode: TextInput.Password
                placeholderText: PamAuth.available ? "Enter Password" : "Click Unlock"
                placeholderTextColor: "#cbd5e1"
                color: "white"
                leftPadding: 14
                background: Rectangle {
                    radius: 19
                    color: Qt.rgba(1, 1, 1, 0.16)
                    border.color: Qt.rgba(1, 1, 1, 0.35)
                }
                Keys.onReturnPressed: {
                    if (!PamAuth.available) lock.locked = false
                    else PamAuth.authenticate(pwField.text)
                }
            }
            NovaButton {
                accent: true
                text: PamAuth.busy ? "…" : "Unlock"
                onClicked: {
                    if (!PamAuth.available) lock.locked = false
                    else PamAuth.authenticate(pwField.text)
                }
            }
        }

        Text {
            visible: lock.errorMsg !== ""
            Layout.alignment: Qt.AlignHCenter
            text: lock.errorMsg
            color: "#fca5a5"
            font.pixelSize: 12
        }
    }
}
