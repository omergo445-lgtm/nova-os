import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaCapture

Window {
    id: win
    visible: true
    width: 520
    height: 220
    title: "Nova Capture"
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint

    CaptureBackend { id: cap }

    property int delaySec: 0

    GlassSurface {
        anchors.fill: parent
        radius: 20
        elevated: true

        ColumnLayout {
            anchors.fill: parent; anchors.margins: 18; spacing: 12

            RowLayout {
                Layout.fillWidth: true
                Text { text: "NOVA Capture"; color: NovaTheme.ink; font.pixelSize: 15; font.weight: Font.Bold }
                Item { Layout.fillWidth: true }
                Repeater {
                    model: [0, 3, 5]
                    delegate: NovaButton {
                        required property int modelData
                        accent: win.delaySec === modelData
                        text: modelData === 0 ? "Instant" : (modelData + "s")
                        onClicked: win.delaySec = modelData
                    }
                }
                NovaButton { flat: true; text: "✕"; onClicked: Qt.quit() }
            }

            RowLayout {
                Layout.fillWidth: true; spacing: 10
                NovaButton {
                    Layout.fillWidth: true; implicitHeight: 52; accent: true
                    text: "Region Screenshot"
                    onClicked: cap.captureRegion()
                }
                NovaButton {
                    Layout.fillWidth: true; implicitHeight: 52
                    text: "Full Screen"
                    onClicked: cap.captureFullScreen(win.delaySec)
                }
                NovaButton {
                    Layout.fillWidth: true; implicitHeight: 52
                    danger: cap.recording
                    accent: cap.recording
                    text: cap.recording ? "■ Stop Recording" : "● Record Screen"
                    onClicked: cap.toggleRecording()
                }
            }

            RowLayout {
                Layout.fillWidth: true
                Text {
                    Layout.fillWidth: true
                    text: cap.statusText
                    color: NovaTheme.inkMuted; font.pixelSize: 12; elide: Text.ElideMiddle
                }
                NovaButton {
                    visible: cap.lastSaved !== ""
                    text: "Open Folder"
                    onClicked: SystemBridge.launchDetached("nova-files", [cap.lastSaved.replace(/\/[^\/]+$/, "")])
                }
            }
        }
    }
}
