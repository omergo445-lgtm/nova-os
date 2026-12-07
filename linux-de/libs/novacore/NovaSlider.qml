import QtQuick
import QtQuick.Controls.Basic

Slider {
    id: c
    implicitHeight: 28
    background: Rectangle {
        x: c.leftPadding
        y: c.topPadding + c.availableHeight / 2 - height / 2
        width: c.availableWidth
        height: 8
        radius: 4
        color: NovaTheme.hover
        Rectangle {
            width: c.visualPosition * parent.width
            height: parent.height
            radius: 4
            color: NovaTheme.accent
        }
    }
    handle: Rectangle {
        x: c.leftPadding + c.visualPosition * (c.availableWidth - width)
        y: c.topPadding + c.availableHeight / 2 - height / 2
        width: 18; height: 18; radius: 9
        color: "white"
        border.color: NovaTheme.border
        scale: c.pressed ? 1.15 : 1
        Behavior on scale { NumberAnimation { duration: 100 } }
    }
}
