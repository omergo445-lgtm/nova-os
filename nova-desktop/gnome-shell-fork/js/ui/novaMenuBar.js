import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GnomeDesktop from 'gi://GnomeDesktop';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from './main.js';
import * as PanelMenu from './panelMenu.js';
import * as PopupMenu from './popupMenu.js';
import * as SystemActions from '../misc/systemActions.js';
import * as Util from '../misc/util.js';

function _spawnApp(cmd) {
    try {
        Util.spawnCommandLine(cmd);
    } catch (e) {
        console.warn(`NOVA MenuBar: failed to launch '${cmd}': ${e.message}`);
    }
}

export class NovaAppleMenuButton extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.0, 'NOVA Menu');
        this.add_style_class_name('nova-apple-menu-btn');

        const box = new St.BoxLayout({
            style_class: 'panel-status-menu-box',
            y_align: Clutter.ActorAlign.CENTER,
        });

        const label = new St.Label({
            text: '',
            y_align: Clutter.ActorAlign.CENTER,
            style: 'font-size: 15px; font-weight: 700;',
        });
        box.add_child(label);
        this.add_child(box);

        this._systemActions = SystemActions.getDefault();
        this._buildMenu();
    }

    _buildMenu() {
        this.menu.addAction('About This NOVA Mac', () => _spawnApp('nova-settings --panel=about'));
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('System Settings…', () => _spawnApp('nova-settings'));
        this.menu.addAction('App Store…', () => _spawnApp('nova-store'));
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Force Quit…', () => Main.overview.toggle());
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Sleep', () => this._systemActions.activateSuspend());
        this.menu.addAction('Restart…', () => this._systemActions.activateRestart());
        this.menu.addAction('Shut Down…', () => this._systemActions.activatePowerOff());
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Lock Screen', () => this._systemActions.activateLockScreen());
        this.menu.addAction('Log Out…', () => this._systemActions.activateLogout());
    }
}

export class NovaAppMenuButton extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.0, 'Active Application');

        this._box = new St.BoxLayout({
            style_class: 'panel-status-menu-box',
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._label = new St.Label({
            text: 'Finder',
            style_class: 'nova-app-menu-label',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._box.add_child(this._label);
        this.add_child(this._box);

        this._tracker = Shell.WindowTracker.get_default();
        this._focusAppId = this._tracker.connect('notify::focus-app', () => this._sync());
        this._focusWinId = global.display.connect('notify::focus-window', () => this._sync());
        this._sync();
    }

    _sync() {
        this.menu.removeAll();
        const app = this._tracker.focus_app;
        const appName = app ? app.get_name() : 'Finder';
        this._label.set_text(appName);

        this.menu.addAction(`About ${appName}`, () => _spawnApp('nova-settings --panel=about'));
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Settings…', () => _spawnApp('nova-settings'));
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction(`Hide ${appName}`, () => {
            const win = global.display.focus_window;
            if (win)
                win.minimize();
        });
        this.menu.addAction(`Quit ${appName}`, () => {
            const win = global.display.focus_window;
            if (win)
                win.delete(global.get_current_time());
            else if (app)
                app.request_quit();
        });
    }

    destroy() {
        if (this._focusAppId) {
            this._tracker.disconnect(this._focusAppId);
            this._focusAppId = 0;
        }
        if (this._focusWinId) {
            global.display.disconnect(this._focusWinId);
            this._focusWinId = 0;
        }
        super.destroy();
    }
}

export class NovaSpotlightButton extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Spotlight Search', true);

        const icon = new St.Icon({
            icon_name: 'system-search-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(icon);

        this.connect('button-press-event', () => {
            Main.novaSpotlight?.toggle();
            return Clutter.EVENT_STOP;
        });
    }
}

export class NovaWifiIndicator extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Wi-Fi');
        this._icon = new St.Icon({
            icon_name: 'network-wireless-signal-excellent-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        this.menu.addAction('Wi-Fi Settings…', () => _spawnApp('nova-settings --panel=wifi'));
    }
}

export class NovaBluetoothIndicator extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Bluetooth');
        this._icon = new St.Icon({
            icon_name: 'bluetooth-active-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        this.menu.addAction('Bluetooth Settings…', () => _spawnApp('nova-settings --panel=bluetooth'));
    }
}

export class NovaVolumeIndicator extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Sound');
        this._icon = new St.Icon({
            icon_name: 'audio-volume-high-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        this.menu.addAction('Sound Settings…', () => _spawnApp('nova-settings --panel=sound'));
    }
}

export class NovaBatteryIndicator extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Battery');
        const box = new St.BoxLayout({
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._pctLabel = new St.Label({
            text: '',
            style_class: 'nova-battery-label',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._icon = new St.Icon({
            icon_name: 'battery-full-symbolic',
            style_class: 'system-status-icon',
        });
        box.add_child(this._pctLabel);
        box.add_child(this._icon);
        this.add_child(box);

        this._syncPower();
        this._timerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 30, () => {
            this._syncPower();
            return GLib.SOURCE_CONTINUE;
        });

        this.menu.addAction('Battery Settings…', () => _spawnApp('nova-settings --panel=power'));
    }

    _syncPower() {
        try {
            const upower = Gio.DBusProxy.new_for_bus_sync(
                Gio.BusType.SYSTEM,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.freedesktop.UPower',
                '/org/freedesktop/UPower/devices/DisplayDevice',
                'org.freedesktop.UPower.Device',
                null
            );
            const isPresent = upower.get_cached_property('IsPresent')?.unpack();
            if (isPresent === false) {
                this.visible = false;
                return;
            }
            const pct = upower.get_cached_property('Percentage')?.unpack();
            const iconName = upower.get_cached_property('IconName')?.unpack();
            if (typeof pct === 'number')
                this._pctLabel.set_text(`${Math.round(pct)}%`);
            if (iconName)
                this._icon.icon_name = iconName;
            this.visible = true;
        } catch {
            this.visible = false;
        }
    }

    destroy() {
        if (this._timerId) {
            GLib.source_remove(this._timerId);
            this._timerId = 0;
        }
        super.destroy();
    }
}

export class NovaControlCenterButton extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Control Center', true);

        const icon = new St.Icon({
            icon_name: 'view-grid-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(icon);

        this.connect('button-press-event', () => {
            Main.novaControlCenter?.toggle(this);
            return Clutter.EVENT_STOP;
        });
    }
}

export class NovaClockButton extends PanelMenu.Button {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init(0.5, 'Date & Time', true);

        this._clock = new GnomeDesktop.WallClock();
        this._label = new St.Label({
            style_class: 'nova-clock-label',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._label);

        this._clockId = this._clock.connect('notify::clock', () => this._updateClock());
        this._updateClock();

        this.connect('button-press-event', () => {
            Main.panel.toggleCalendar?.();
            return Clutter.EVENT_STOP;
        });
    }

    _updateClock() {
        const now = GLib.DateTime.new_now_local();
        this._label.set_text(now.format('%a %b %-d  %-I:%M %p') ?? this._clock.clock);
    }

    destroy() {
        if (this._clockId) {
            this._clock.disconnect(this._clockId);
            this._clockId = 0;
        }
        super.destroy();
    }
}
