import QtQuick

// Crash-isolated host for one extension. Any syntax/import/load error is captured into `error`
// instead of propagating, so a broken extension can never take the shell (or Studio) down.
Item {
    id: root
    property url source
    property string error: ""
    property bool loaded: false
    property Item item: null
    implicitWidth: item ? item.implicitWidth : 0
    implicitHeight: item ? item.implicitHeight : 0

    function reload() {
        if (item) { item.destroy(); item = null }
        loaded = false
        error = ""
        if (source.toString() === "") return
        var comp = Qt.createComponent(source, Component.PreferSynchronous)
        if (comp.status === Component.Error) { error = comp.errorString(); return }
        try {
            var obj = comp.createObject(root, {})
            if (!obj) { error = comp.errorString() || "Extension failed to instantiate"; return }
            item = obj
            loaded = true
        } catch (e) {
            error = String(e)
        }
    }
    Component.onCompleted: reload()
    onSourceChanged: reload()
}
