import QtQuick
import Nova.Core

Rectangle {
    implicitWidth: lbl.implicitWidth + 16
    implicitHeight: 22
    radius: 11
    color: NovaTheme.hover

    Text {
        id: lbl
        anchors.centerIn: parent
        text: Math.round(SystemBridge.cpuPercent) + "% • " + Math.round(SystemBridge.memUsedMb / 1024 * 10) / 10 + "G"
        color: NovaTheme.ink
        font.family: NovaTheme.fontFamily
        font.pixelSize: 11
    }
}
