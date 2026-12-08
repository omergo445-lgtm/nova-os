import QtQuick

// Freedesktop icon-theme icon (Papirus by default) or absolute image path.
// Wrapped in Item with fixed-resolution cached Image so RowLayout/Dock magnification never trigger sourceSize feedback loops.
Item {
    id: root
    property string name: ""
    implicitWidth: 24
    implicitHeight: 24

    Image {
        anchors.fill: parent
        source: root.name ? "image://nicon/" + root.name : ""
        sourceSize: Qt.size(96, 96)
        fillMode: Image.PreserveAspectFit
        smooth: true
        asynchronous: false
    }
}
