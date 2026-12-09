import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as AppFavorites from './appFavorites.js';
import * as Main from './main.js';
import * as Util from '../misc/util.js';

const BASE_ICON_SIZE = 48;
const MAX_MAGNIFICATION = 1.45;
const MAG_RADIUS_PX = 120;

const NOVA_PINNED_APPS = [
    'nova-files.desktop',
    'nova-store.desktop',
    'nova-photos.desktop',
    'nova-player.desktop',
    'nova-capture.desktop',
    'nova-settings.desktop',
    'nova-welcome.desktop',
];

class NovaDockItem extends St.Button {
    static {
        GObject.registerClass(this);
    }

    _init({app = null, label = '', iconName = null, onActivate = null}) {
        super._init({
            style_class: 'nova-dock-item',
            reactive: true,
            can_focus: true,
            track_hover: true,
        });

        this.app = app;
        this._labelText = app ? app.get_name() : label;
        this._onActivate = onActivate;

        const vbox = new St.BoxLayout({
            vertical: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.END,
        });

        if (app) {
            this._icon = app.create_icon_texture(BASE_ICON_SIZE);
        } else {
            this._icon = new St.Icon({
                icon_name: iconName || 'folder',
                icon_size: BASE_ICON_SIZE,
            });
        }
        this._icon.set_pivot_point(0.5, 1.0);

        this._dot = new St.Widget({
            style_class: 'nova-dock-dot-hidden',
            x_align: Clutter.ActorAlign.CENTER,
        });

        vbox.add_child(this._icon);
        vbox.add_child(this._dot);
        this.set_child(vbox);

        this.connect('clicked', () => {
            if (this._onActivate) {
                this._onActivate();
            } else if (this.app) {
                const windows = this.app.get_windows();
                if (windows.length > 0)
                    Main.activateWindow(windows[0]);
                else
                    this.app.open_new_window(-1);
            }
        });
    }

    get labelText() {
        return this._labelText;
    }

    setRunning(running) {
        this._dot.style_class = running ? 'nova-dock-dot' : 'nova-dock-dot-hidden';
    }

    setScale(scale) {
        this._icon.set_scale(scale, scale);
    }
}

export class NovaDock extends St.Widget {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init({
            name: 'novaDockWrapper',
            style_class: 'nova-dock-wrapper',
            layout_manager: new Clutter.BinLayout(),
            reactive: false,
        });

        this._container = new St.BoxLayout({
            style_class: 'nova-dock-container',
            reactive: true,
            y_align: Clutter.ActorAlign.END,
            x_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._container);

        this._tooltip = new St.Label({
            style_class: 'nova-dock-tooltip',
            visible: false,
        });
        Main.layoutManager.addChrome(this._tooltip);

        this._items = [];
        this._appSystem = Shell.AppSystem.get_default();
        this._appSysId = this._appSystem.connect('app-state-changed', () => this._rebuild());
        this._favId = AppFavorites.getAppFavorites().connect('changed', () => this._rebuild());
        this._monitorsId = Main.layoutManager.connect('monitors-changed', () => this._reposition());

        this._container.connect('motion-event', (_actor, event) => {
            const [x] = event.get_coords();
            this._applyMagnification(x);
            return Clutter.EVENT_PROPAGATE;
        });
        this._container.connect('leave-event', () => {
            this._resetMagnification();
            this._tooltip.hide();
            return Clutter.EVENT_PROPAGATE;
        });

        Main.layoutManager.addChrome(this, {
            affectsStruts: false,
            trackFullscreen: true,
        });

        this._rebuild();
        this._reposition();
    }

    _rebuild() {
        this._container.destroy_all_children();
        this._items = [];

        const seenIds = new Set();
        const appsToShow = [];

        for (const id of NOVA_PINNED_APPS) {
            const app = this._appSystem.lookup_app(id);
            if (app) {
                seenIds.add(app.get_id());
                appsToShow.push(app);
            }
        }

        for (const app of AppFavorites.getAppFavorites().getFavorites()) {
            if (!seenIds.has(app.get_id())) {
                seenIds.add(app.get_id());
                appsToShow.push(app);
            }
        }

        for (const app of this._appSystem.get_running()) {
            if (!seenIds.has(app.get_id())) {
                seenIds.add(app.get_id());
                appsToShow.push(app);
            }
        }

        for (const app of appsToShow) {
            const item = new NovaDockItem({app});
            item.setRunning(app.state === Shell.AppState.RUNNING);
            this._wireTooltip(item);
            this._items.push(item);
            this._container.add_child(item);
        }

        // Hairline separator before Downloads & Trash stacks
        const sep = new St.Widget({
            style_class: 'nova-dock-separator',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._container.add_child(sep);

        const downloadsDir = GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) ||
            `${GLib.get_home_dir()}/Downloads`;
        const downloadsItem = new NovaDockItem({
            label: 'Downloads',
            iconName: 'folder-download',
            onActivate: () => Util.spawnCommandLine(`nova-files "${downloadsDir}"`),
        });
        this._wireTooltip(downloadsItem);
        this._items.push(downloadsItem);
        this._container.add_child(downloadsItem);

        const trashItem = new NovaDockItem({
            label: 'Trash',
            iconName: 'user-trash',
            onActivate: () => Util.spawnCommandLine('nova-files trash:///'),
        });
        this._wireTooltip(trashItem);
        this._items.push(trashItem);
        this._container.add_child(trashItem);

        this._reposition();
    }

    _wireTooltip(item) {
        item.connect('enter-event', () => {
            this._tooltip.set_text(item.labelText);
            this._tooltip.show();
            const [ix, iy] = item.get_transformed_position();
            const [iw] = item.get_transformed_size();
            const [, tw] = this._tooltip.get_preferred_width(-1);
            const [, th] = this._tooltip.get_preferred_height(-1);
            this._tooltip.set_position(
                Math.round(ix + (iw - tw) / 2),
                Math.round(iy - th - 10)
            );
            return Clutter.EVENT_PROPAGATE;
        });
    }

    _applyMagnification(pointerX) {
        for (const item of this._items) {
            const [ix] = item.get_transformed_position();
            const [iw] = item.get_transformed_size();
            const center = ix + iw / 2;
            const dist = Math.abs(pointerX - center);
            if (dist < MAG_RADIUS_PX) {
                const factor = Math.cos((dist / MAG_RADIUS_PX) * (Math.PI / 2));
                const scale = 1.0 + (MAX_MAGNIFICATION - 1.0) * factor;
                item.setScale(scale);
            } else {
                item.setScale(1.0);
            }
        }
    }

    _resetMagnification() {
        for (const item of this._items)
            item.setScale(1.0);
    }

    _reposition() {
        const monitor = Main.layoutManager.primaryMonitor;
        if (!monitor)
            return;
        const [, natW] = this.get_preferred_width(-1);
        const [, natH] = this.get_preferred_height(-1);
        this.set_position(
            Math.round(monitor.x + (monitor.width - natW) / 2),
            Math.round(monitor.y + monitor.height - natH - 4)
        );
    }

    destroy() {
        if (this._appSysId) {
            this._appSystem.disconnect(this._appSysId);
            this._appSysId = 0;
        }
        if (this._favId) {
            AppFavorites.getAppFavorites().disconnect(this._favId);
            this._favId = 0;
        }
        if (this._monitorsId) {
            Main.layoutManager.disconnect(this._monitorsId);
            this._monitorsId = 0;
        }
        this._tooltip.destroy();
        super.destroy();
    }
}
