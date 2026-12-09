import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from './main.js';
import * as Util from '../misc/util.js';

const SETTINGS_SHORTCUTS = [
    {title: 'System Settings — Wi-Fi', cmd: 'nova-settings --panel=wifi', icon: 'network-wireless-symbolic'},
    {title: 'System Settings — Bluetooth', cmd: 'nova-settings --panel=bluetooth', icon: 'bluetooth-symbolic'},
    {title: 'System Settings — Wallpapers', cmd: 'nova-settings --panel=wallpaper', icon: 'preferences-desktop-wallpaper-symbolic'},
    {title: 'System Settings — Appearance', cmd: 'nova-settings --panel=appearance', icon: 'preferences-desktop-theme-symbolic'},
    {title: 'System Settings — About This Mac', cmd: 'nova-settings --panel=about', icon: 'computer-symbolic'},
];

export class NovaSpotlight extends St.Widget {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init({
            name: 'novaSpotlightBackdrop',
            style_class: 'nova-spotlight-backdrop',
            layout_manager: new Clutter.BinLayout(),
            reactive: true,
            visible: false,
        });

        this._panel = new St.BoxLayout({
            style_class: 'nova-spotlight',
            vertical: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.START,
            reactive: true,
        });
        this.add_child(this._panel);

        const inputRow = new St.BoxLayout({
            y_align: Clutter.ActorAlign.CENTER,
            style: 'spacing: 10px;',
        });
        inputRow.add_child(new St.Icon({
            icon_name: 'system-search-symbolic',
            icon_size: 22,
        }));

        this._entry = new St.Entry({
            style_class: 'nova-spotlight-entry',
            hint_text: 'Spotlight Search',
            can_focus: true,
            x_expand: true,
        });
        inputRow.add_child(this._entry);
        this._panel.add_child(inputRow);

        this._divider = new St.Widget({
            style_class: 'nova-spotlight-divider',
            visible: false,
        });
        this._panel.add_child(this._divider);

        this._resultsBox = new St.BoxLayout({
            vertical: true,
            style: 'spacing: 2px;',
        });
        this._panel.add_child(this._resultsBox);

        this._results = [];
        this._selectedIndex = 0;
        this._grab = null;

        this._entry.clutter_text.connect('text-changed', () => this._updateResults());
        this._entry.clutter_text.connect('key-press-event', (_actor, event) => this._onKeyPress(event));
        this.connect('button-press-event', (_actor, event) => {
            if (event.get_source() === this)
                this.close();
            return Clutter.EVENT_STOP;
        });

        Main.layoutManager.addChrome(this, {
            affectsStruts: false,
            trackFullscreen: false,
        });
    }

    _onKeyPress(event) {
        const sym = event.get_key_symbol();
        if (sym === Clutter.KEY_Escape) {
            this.close();
            return Clutter.EVENT_STOP;
        }
        if (sym === Clutter.KEY_Down) {
            if (this._results.length > 0) {
                this._selectedIndex = (this._selectedIndex + 1) % this._results.length;
                this._highlightSelected();
            }
            return Clutter.EVENT_STOP;
        }
        if (sym === Clutter.KEY_Up) {
            if (this._results.length > 0) {
                this._selectedIndex = (this._selectedIndex - 1 + this._results.length) % this._results.length;
                this._highlightSelected();
            }
            return Clutter.EVENT_STOP;
        }
        if (sym === Clutter.KEY_Return || sym === Clutter.KEY_KP_Enter) {
            const item = this._results[this._selectedIndex];
            if (item)
                this._activate(item);
            return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _updateResults() {
        this._resultsBox.destroy_all_children();
        this._results = [];
        this._selectedIndex = 0;

        const query = this._entry.get_text().trim();
        if (!query) {
            this._divider.hide();
            return;
        }

        const qLower = query.toLowerCase();

        // Safe arithmetic evaluation (digits, operators, parens only)
        const expr = query.startsWith('=') ? query.slice(1).trim() : query;
        if (/^[0-9+\-*/().\s]+$/.test(expr) && /[+\-*/]/.test(expr)) {
            try {
                const val = Function(`"use strict"; return (${expr});`)();
                if (typeof val === 'number' && Number.isFinite(val)) {
                    this._results.push({
                        title: `= ${val}`,
                        subtitle: `Calculator (${expr})`,
                        iconName: 'accessories-calculator-symbolic',
                        onActivate: () => St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, String(val)),
                    });
                }
            } catch {
                // ignore malformed expression
            }
        }

        // Installed Applications
        const appSys = Shell.AppSystem.get_default();
        const apps = appSys.get_installed().filter(info => {
            if (info.get_nodisplay())
                return false;
            const name = (info.get_name() || '').toLowerCase();
            const desc = (info.get_description() || '').toLowerCase();
            return name.includes(qLower) || desc.includes(qLower);
        }).slice(0, 6);

        for (const info of apps) {
            this._results.push({
                title: info.get_name(),
                subtitle: info.get_description() || 'Application',
                gicon: info.get_icon(),
                onActivate: () => {
                    const app = appSys.lookup_app(info.get_id());
                    app?.open_new_window(-1);
                },
            });
        }

        // System Settings shortcuts
        for (const s of SETTINGS_SHORTCUTS) {
            if (s.title.toLowerCase().includes(qLower)) {
                this._results.push({
                    title: s.title,
                    subtitle: 'System Settings',
                    iconName: s.icon,
                    onActivate: () => Util.spawnCommandLine(s.cmd),
                });
            }
        }

        this._divider.visible = this._results.length > 0;
        this._results.slice(0, 8).forEach((item, idx) => {
            const row = new St.Button({
                style_class: 'nova-spotlight-row',
                reactive: true,
                x_expand: true,
            });
            const box = new St.BoxLayout({y_align: Clutter.ActorAlign.CENTER});
            const icon = item.gicon
                ? new St.Icon({gicon: item.gicon, icon_size: 24})
                : new St.Icon({icon_name: item.iconName || 'application-x-executable', icon_size: 24});
            box.add_child(icon);

            const labels = new St.BoxLayout({vertical: true, style: 'margin-left: 12px;'});
            labels.add_child(new St.Label({text: item.title, style_class: 'nova-spotlight-row-title'}));
            labels.add_child(new St.Label({text: item.subtitle, style_class: 'nova-spotlight-row-sub'}));
            box.add_child(labels);

            row.set_child(box);
            row.connect('clicked', () => this._activate(item));
            item._row = row;
            if (idx === 0)
                row.add_style_class_name('nova-spotlight-row-selected');
            this._resultsBox.add_child(row);
        });
    }

    _highlightSelected() {
        this._results.forEach((item, idx) => {
            if (!item._row)
                return;
            if (idx === this._selectedIndex)
                item._row.add_style_class_name('nova-spotlight-row-selected');
            else
                item._row.remove_style_class_name('nova-spotlight-row-selected');
        });
    }

    _activate(item) {
        this.close();
        item.onActivate?.();
    }

    open() {
        if (this.visible)
            return;
        const monitor = Main.layoutManager.primaryMonitor;
        if (monitor) {
            this.set_position(monitor.x, monitor.y);
            this.set_size(monitor.width, monitor.height);
            this._panel.set_style(`margin-top: ${Math.round(monitor.height * 0.18)}px;`);
        }
        this._entry.set_text('');
        this._updateResults();
        this.show();
        this._grab = Main.pushModal(this);
        this._entry.grab_key_focus();
    }

    close() {
        if (!this.visible)
            return;
        if (this._grab) {
            Main.popModal(this._grab);
            this._grab = null;
        }
        this.hide();
    }

    toggle() {
        if (this.visible)
            this.close();
        else
            this.open();
    }
}
