import QtQuick

// Freedesktop icon-theme icon (Papirus by default) or absolute image path.
// Must remain synchronous because QQuickImageProvider::Pixmap / QIcon::fromTheme run on the GUI thread.
Image {
    id: root
    property string name: ""
    source: name ? "image://nicon/" + name : ""
    sourceSize: Qt.size(Math.max(16, width) * 2, Math.max(16, height) * 2)
    fillMode: Image.PreserveAspectFit
    smooth: true
    asynchronous: false
}
