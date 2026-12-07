import QtQuick
import Nova.Core
import NovaShell

QtObject {
    id: root

    property DesktopEntryModel apps: DesktopEntryModel {}
    property ExtensionManager extensions: ExtensionManager {}

    property WallpaperWindow wallpaper: WallpaperWindow {
        extMgr: root.extensions
    }

    property TopPanel topBar: TopPanel {
        extMgr: root.extensions
        onRequestSpotlight: {
            controlCenter.open = false
            notifications.open = false
            spotlight.open = !spotlight.open
        }
        onRequestControlCenter: {
            spotlight.open = false
            notifications.open = false
            controlCenter.open = !controlCenter.open
        }
        onRequestNotifications: {
            spotlight.open = false
            controlCenter.open = false
            notifications.open = !notifications.open
        }
        onRequestLock: {
            spotlight.open = false
            controlCenter.open = false
            notifications.open = false
            lockScreen.locked = true
        }
    }

    property DockPanel dock: DockPanel {
        extMgr: root.extensions
        appModel: root.apps
    }

    property ControlCenter controlCenter: ControlCenter {
        extMgr: root.extensions
    }

    property Spotlight spotlight: Spotlight {
        appModel: root.apps
        extMgr: root.extensions
    }

    property NotificationDrawer notifications: NotificationDrawer {}

    property LockOverlay lockScreen: LockOverlay {}

    property Connections dbusConns: Connections {
        target: ShellService
        function onToggleSpotlight() { root.topBar.requestSpotlight() }
        function onToggleControlCenter() { root.topBar.requestControlCenter() }
        function onToggleNotifications() { root.topBar.requestNotifications() }
        function onLockScreen() { root.topBar.requestLock() }
        function onOsd(kind) { root.topBar.flashOsd(kind) }
        function onReloadExtensions() {
            root.extensions.clearComponentCache()
            root.extensions.reload()
        }
    }
}
