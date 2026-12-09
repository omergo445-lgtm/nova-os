import Gio from 'gi://Gio';

/**
 * Ensures macOS 27 traffic-light window controls (top-left close,minimize,maximize)
 * and Hatter-Blue default icon theme are applied in the NOVA Desktop session.
 */
export function applyNovaDesktopDefaults() {
    try {
        const iface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        if (iface.get_string('icon-theme') !== 'Hatter-Blue')
            iface.set_string('icon-theme', 'Hatter-Blue');
    } catch (e) {
        console.warn(`NOVA: failed to set Hatter-Blue icon theme: ${e.message}`);
    }

    try {
        const wmPrefs = new Gio.Settings({schema_id: 'org.gnome.desktop.wm.preferences'});
        if (wmPrefs.get_string('button-layout') !== 'close,minimize,maximize:')
            wmPrefs.set_string('button-layout', 'close,minimize,maximize:');
    } catch (e) {
        console.warn(`NOVA: failed to set traffic-light button-layout: ${e.message}`);
    }
}
