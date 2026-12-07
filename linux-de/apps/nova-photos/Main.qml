import QtQuick
import QtQuick.Effects
import QtQuick.Layouts
import QtQuick.Window
import Nova.Core
import NovaPhotos

Window {
    id: win
    visible: true
    width: 960
    height: 620
    title: "Nova Photos"
    color: NovaTheme.surface

    PhotosBackend { id: backend }

    property int currentIdx: 0
    property real zoom: 1.0
    property int angle: 0
    property real exposure: 0.0
    property real contrast: 0.0
    readonly property string currentImage: (backend.images.length > 0 && currentIdx >= 0 && currentIdx < backend.images.length)
                                           ? backend.images[currentIdx] : ""

    Component.onCompleted: {
        var args = Qt.application.arguments
        if (args.length > 1 && !args[1].startsWith("-")) {
            var idx = backend.indexOfFile(args[1])
            if (idx >= 0) currentIdx = idx
        }
    }

    ColumnLayout {
        anchors.fill: parent; spacing: 0

        // Toolbar
        Rectangle {
            Layout.fillWidth: true; height: 44; color: NovaTheme.elevated; border.color: NovaTheme.border
            RowLayout {
                anchors.fill: parent; anchors.leftMargin: 12; anchors.rightMargin: 12; spacing: 8
                Text { text: win.currentImage ? win.currentImage.split("/").pop() : "Nova Photos"; color: NovaTheme.ink; font.weight: Font.Bold; Layout.fillWidth: true; elide: Text.ElideRight }
                NovaButton { text: "−"; onClicked: win.zoom = Math.max(0.25, win.zoom - 0.25) }
                NovaButton { text: Math.round(win.zoom * 100) + "%"; onClicked: { win.zoom = 1.0; win.angle = 0; win.exposure = 0; win.contrast = 0 } }
                NovaButton { text: "+"; onClicked: win.zoom = Math.min(4.0, win.zoom + 0.25) }
                NovaButton { text: "↻ 90°"; onClicked: win.angle = (win.angle + 90) % 360 }
                NovaButton {
                    accent: true
                    enabled: win.currentImage !== ""
                    text: "Set as Wallpaper"
                    onClicked: NovaTheme.wallpaper = win.currentImage
                }
            }
        }

        // Main Viewer Canvas
        Item {
            Layout.fillWidth: true; Layout.fillHeight: true; clip: true

            Image {
                id: rawImg
                anchors.centerIn: parent
                width: parent.width * 0.88 * win.zoom
                height: parent.height * 0.88 * win.zoom
                rotation: win.angle
                source: win.currentImage !== "" ? ("file://" + win.currentImage) : ""
                fillMode: Image.PreserveAspectFit
                visible: NovaTheme.liteGpu
                smooth: true
            }

            MultiEffect {
                anchors.fill: rawImg
                rotation: win.angle
                visible: !NovaTheme.liteGpu && win.currentImage !== ""
                source: rawImg
                brightness: win.exposure
                contrast: win.contrast
            }
        }

        // Adjustments + Filmstrip Footer
        GlassSurface {
            Layout.fillWidth: true; implicitHeight: 96; radius: 0
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 8; spacing: 6
                RowLayout {
                    Layout.fillWidth: true; spacing: 14
                    Text { text: "Brightness"; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                    NovaSlider { from: -0.5; to: 0.5; value: win.exposure; onMoved: win.exposure = value; Layout.preferredWidth: 160 }
                    Text { text: "Contrast"; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                    NovaSlider { from: -0.5; to: 0.5; value: win.contrast; onMoved: win.contrast = value; Layout.preferredWidth: 160 }
                    Item { Layout.fillWidth: true }
                    Text { text: (backend.images.length > 0 ? (win.currentIdx + 1) : 0) + " / " + backend.images.length; color: NovaTheme.inkMuted; font.pixelSize: 12 }
                }
                ListView {
                    Layout.fillWidth: true; height: 46
                    orientation: ListView.Horizontal; spacing: 6; clip: true
                    model: backend.images
                    delegate: Rectangle {
                        required property string modelData
                        required property int index
                        width: 68; height: 44; radius: 7; clip: true
                        border.color: index === win.currentIdx ? NovaTheme.accent : NovaTheme.border
                        border.width: index === win.currentIdx ? 2 : 1
                        Image { anchors.fill: parent; anchors.margins: 2; source: "file://" + modelData; fillMode: Image.PreserveAspectCrop; asynchronous: true }
                        MouseArea { anchors.fill: parent; onClicked: win.currentIdx = index }
                    }
                }
            }
        }
    }
}
