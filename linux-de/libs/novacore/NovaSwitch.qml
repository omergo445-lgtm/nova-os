import QtQuick
import QtQuick.Controls.Basic

Switch {
    id: c
    implicitWidth: 40
    implicitHeight: 24
    indicator: Rectangle {
        implicitWidth: 40; implicitHeight: 24; radius: 12
        color: c.checked ? NovaTheme.accent : NovaTheme.active
        Behavior on color { ColorAnimation { duration: 140 } }
        Rectangle {
            x: c.checked ? parent.width - width - 2 : 2
            y: 2; width: 20; height: 20; radius: 10; color: "white"
            Behavior on x { NumberAnimation { duration: 160; easing.type: Easing.OutCubic } }
        }
    }
}
