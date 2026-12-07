import QtQuick
import Nova.Core

NovaButton {
    implicitWidth: 146
    implicitHeight: 42
    accent: SystemBridge.caffeine
    text: SystemBridge.caffeine ? "☕ Awake" : "☕ Caffeine"
    onClicked: SystemBridge.caffeine = !SystemBridge.caffeine
}
