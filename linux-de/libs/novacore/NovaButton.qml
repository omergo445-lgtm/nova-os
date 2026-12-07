import QtQuick
import QtQuick.Controls.Basic

Button {
    id: c
    property bool accent: false
    property bool danger: false
    implicitHeight: 30
    leftPadding: 12
    rightPadding: 12
    font.family: NovaTheme.fontFamily
    font.pixelSize: 13
    contentItem: Text {
        text: c.text
        font: c.font
        color: c.accent ? "white" : c.danger ? "#ff6b6b" : NovaTheme.ink
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    background: Rectangle {
        radius: 8
        color: c.accent ? (c.down ? Qt.darker(NovaTheme.accent, 1.25) : c.hovered ? Qt.lighter(NovaTheme.accent, 1.1) : NovaTheme.accent)
                        : c.down ? NovaTheme.active
                        : c.hovered ? NovaTheme.hover
                        : c.flat ? "transparent" : NovaTheme.hover
        Behavior on color { ColorAnimation { duration: 110 } }
    }
}
