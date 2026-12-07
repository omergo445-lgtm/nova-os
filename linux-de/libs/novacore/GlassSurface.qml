import QtQuick
import QtQuick.Effects

// Liquid-glass surface. When `backdrop` is set (the shell passes the wallpaper), the area behind the
// surface is blurred (fake backdrop blur: Wayland clients cannot sample other windows). In Lite-GPU
// mode, or without a backdrop, it degrades to a cheap translucent acrylic fill.
Item {
    id: root
    property real radius: 14
    property bool elevated: false
    property url backdrop: ""
    property rect backdropRect: Qt.rect(0, 0, 0, 0)   // this surface's position in wallpaper space
    property size backdropSize: Qt.size(0, 0)         // wallpaper (screen) size
    readonly property bool useBlur: backdrop != "" && !NovaTheme.liteGpu && backdropSize.width > 0

    Rectangle {
        id: mask
        anchors.fill: parent
        radius: root.radius
        visible: false
        layer.enabled: root.useBlur
    }
    Item {
        id: blurSource
        anchors.fill: parent
        visible: false
        layer.enabled: root.useBlur
        Image {
            x: -root.backdropRect.x
            y: -root.backdropRect.y
            width: root.backdropSize.width
            height: root.backdropSize.height
            source: root.useBlur ? root.backdrop : ""
            fillMode: Image.PreserveAspectCrop
            asynchronous: true
            sourceSize: Qt.size(root.backdropSize.width / 2, root.backdropSize.height / 2)
        }
    }
    MultiEffect {
        anchors.fill: parent
        visible: root.useBlur
        source: blurSource
        blurEnabled: true
        blur: 1.0
        blurMax: NovaTheme.blurRadius
        saturation: NovaTheme.clearGlass ? 0.3 : 0.1
        maskEnabled: true
        maskSource: mask
    }
    Rectangle {
        anchors.fill: parent
        radius: root.radius
        color: root.elevated ? Qt.alpha(NovaTheme.elevated, Math.min(0.97, NovaTheme.scrimAlpha + 0.12)) : NovaTheme.glass
        border.color: NovaTheme.border
        border.width: 1
    }
    // specular top edge
    Rectangle {
        x: root.radius * 0.7
        y: 1
        width: parent.width - root.radius * 1.4
        height: 1
        radius: 1
        color: NovaTheme.specular
        opacity: 0.8
    }
}
