import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from './main.js';
import * as Slider from './slider.js';
import * as Util from '../misc/util.js';

export class NovaControlCenter extends St.BoxLayout {
    static {
        GObject.registerClass(this);
    }

    _init() {
        super._init({
            name: 'novaControlCenter',
            style_class: 'nova-control-center',
            vertical: true,
            reactive: true,
            visible: false,
        });

        this._wifiOn = true;
        this._btOn = true;
        this._dndOn = false;

        this._buildConnectivityCard();
        this._buildSliderCard('Display', 'display-brightness-symbolic', val => {
            const pct = Math.round(val * 100);
            Util.spawnCommandLine(`brightnessctl set ${pct}%`);
        });
        this._buildSliderCard('Sound', 'audio-volume-high-symbolic', val => {
            const pct = Math.round(val * 100);
            Util.spawnCommandLine(`wpctl set-volume @DEFAULT_AUDIO_SINK@ ${pct}%`);
        });
        this._buildThemeCard();

        Main.layoutManager.addChrome(this, {
            affectsStruts: false,
            trackFullscreen: false,
        });
    }

    _buildConnectivityCard() {
        const card = new St.BoxLayout({
            style_class: 'nova-cc-card',
            vertical: true,
        });

        const row1 = this._makeToggleTile(
            'Wi-Fi',
            'Connected',
            'network-wireless-signal-excellent-symbolic',
            () => this._wifiOn,
            () => {
                this._wifiOn = !this._wifiOn;
                Util.spawnCommandLine(`nmcli radio wifi ${this._wifiOn ? 'on' : 'off'}`);
                return this._wifiOn;
            }
        );

        const row2 = this._makeToggleTile(
            'Bluetooth',
            'On',
            'bluetooth-active-symbolic',
            () => this._btOn,
            () => {
                this._btOn = !this._btOn;
                Util.spawnCommandLine(`bluetoothctl power ${this._btOn ? 'on' : 'off'}`);
                return this._btOn;
            }
        );

        const row3 = this._makeToggleTile(
            'Focus',
            'Do Not Disturb',
            'weather-clear-night-symbolic',
            () => this._dndOn,
            () => {
                this._dndOn = !this._dndOn;
                try {
                    const notif = new Gio.Settings({schema_id: 'org.gnome.desktop.notifications'});
                    notif.set_boolean('show-banners', !this._dndOn);
                } catch {
                    // ignore if schema missing in headless test
                }
                return this._dndOn;
            }
        );

        card.add_child(row1);
        card.add_child(row2);
        card.add_child(row3);
        this.add_child(card);
    }

    _makeToggleTile(title, subtitle, iconName, isActiveFn, onToggle) {
        const btn = new St.Button({
            style_class: 'nova-cc-tile',
            reactive: true,
            x_expand: true,
        });

        const row = new St.BoxLayout({
            y_align: Clutter.ActorAlign.CENTER,
            x_expand: true,
        });

        const circle = new St.Bin({
            style_class: isActiveFn() ? 'nova-cc-icon-circle-active' : 'nova-cc-icon-circle',
            child: new St.Icon({icon_name: iconName, icon_size: 16}),
        });

        const textCol = new St.BoxLayout({
            vertical: true,
            y_align: Clutter.ActorAlign.CENTER,
            style: 'margin-left: 10px;',
        });
        textCol.add_child(new St.Label({text: title, style_class: 'nova-cc-title'}));
        const subLabel = new St.Label({text: subtitle, style_class: 'nova-cc-subtitle'});
        textCol.add_child(subLabel);

        row.add_child(circle);
        row.add_child(textCol);
        btn.set_child(row);

        btn.connect('clicked', () => {
            const active = onToggle();
            circle.style_class = active ? 'nova-cc-icon-circle-active' : 'nova-cc-icon-circle';
            subLabel.set_text(active ? 'On' : 'Off');
        });

        return btn;
    }

    _buildSliderCard(title, iconName, onChange) {
        const card = new St.BoxLayout({
            style_class: 'nova-cc-card',
            vertical: true,
        });

        const header = new St.BoxLayout({y_align: Clutter.ActorAlign.CENTER});
        header.add_child(new St.Icon({icon_name: iconName, icon_size: 15, style: 'margin-right: 8px;'}));
        header.add_child(new St.Label({text: title, style_class: 'nova-cc-title'}));
        card.add_child(header);

        const slider = new Slider.Slider(0.75);
        slider.add_style_class_name('nova-cc-slider');
        slider.connect('notify::value', () => onChange(slider.value));
        card.add_child(slider);

        this.add_child(card);
    }

    _buildThemeCard() {
        const card = new St.BoxLayout({
            style_class: 'nova-cc-card',
            vertical: true,
        });
        card.add_child(new St.Label({text: 'Appearance', style_class: 'nova-cc-title'}));

        const row = new St.BoxLayout({
            style: 'spacing: 6px; margin-top: 4px;',
            x_expand: true,
        });

        for (const [label, cssName] of [
            ['Dark', 'nova-shell-dark.css'],
            ['Light', 'nova-shell-light.css'],
            ['Midnight', 'nova-shell-midnight.css'],
        ]) {
            const pill = new St.Button({
                label,
                style_class: 'nova-cc-pill-btn',
                x_expand: true,
            });
            pill.connect('clicked', () => {
                Main.setThemeStylesheet(`resource:///org/gnome/shell/theme/${cssName}`);
                Main.loadTheme();
            });
            row.add_child(pill);
        }

        card.add_child(row);
        this.add_child(card);
    }

    toggle() {
        if (this.visible) {
            this.hide();
            return;
        }
        const monitor = Main.layoutManager.primaryMonitor;
        if (monitor) {
            const [, natW] = this.get_preferred_width(-1);
            this.set_position(
                Math.round(monitor.x + monitor.width - natW - 10),
                Math.round(monitor.y + 32)
            );
        }
        this.show();
    }
}
