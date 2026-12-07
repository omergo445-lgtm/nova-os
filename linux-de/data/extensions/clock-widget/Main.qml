import QtQuick
import Nova.Core

GlassSurface {
    implicitWidth: 220
    implicitHeight: 108
    radius: 20

    property string nowText: Qt.formatDateTime(new Date(), "HH:mm")
    property string dateText: Qt.formatDateTime(new Date(), "dddd, MMM d")

    Timer {
        interval: 15000; running: true; repeat: true
        onTriggered: {
            parent.nowText = Qt.formatDateTime(new Date(), "HH:mm")
            parent.dateText = Qt.formatDateTime(new Date(), "dddd, MMM d")
        }
    }

    Column {
        anchors.left: parent.left
        anchors.verticalCenter: parent.verticalCenter
        anchors.leftMargin: 16
        spacing: 2
        Text { text: nowText; color: NovaTheme.ink; font.pixelSize: 34; font.weight: Font.Bold }
        Text { text: dateText; color: NovaTheme.inkMuted; font.pixelSize: 12 }
        Text { text: SystemBridge.hostName + " • NOVA DE"; color: NovaTheme.accent; font.pixelSize: 11; font.weight: Font.DemiBold }
    }
}
