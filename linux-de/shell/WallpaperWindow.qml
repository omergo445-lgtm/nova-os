import QtQuick
import QtQuick.Window
import Nova.Core

Window {
    id: win
    width: Screen.width > 0 ? Screen.width : 1440
    height: Screen.height > 0 ? Screen.height : 900
    color: "#0b0f17"
    title: "NOVA Wallpaper"
    property alias extHost: extRepeater
    property ExtensionManager extMgr

    LayerSurface {
        window: win
        layer: "background"
        anchors: ["top", "bottom", "left", "right"]
        exclusiveZone: -1
        scope: "nova-wallpaper"
    }

    Image {
        anchors.fill: parent
        source: NovaTheme.wallpaper ? ("file://" + NovaTheme.wallpaper) : ""
        fillMode: Image.PreserveAspectCrop
        asynchronous: true
        smooth: true
    }

    // Subtle vignette for GNOME-clean desktop contrast
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: Qt.rgba(0, 0, 0, 0.22) }
            GradientStop { position: 0.15; color: "transparent" }
            GradientStop { position: 0.85; color: "transparent" }
            GradientStop { position: 1.0; color: Qt.rgba(0, 0, 0, 0.28) }
        }
    }

    // Desktop Widget Extensions Slot (top-left, GNOME/macOS clean stack)
    Column {
        anchors.left: parent.left
        anchors.top: parent.top
        anchors.leftMargin: 20
        anchors.topMargin: 44
        spacing: 14

        Repeater {
            id: extRepeater
            model: win.extMgr ? win.extMgr.forSlot("desktop.widget") : []
            delegate: ExtensionSlot {
                required property var modelData
                source: modelData.source || ""
            }
        }
    }
}
