"""Theme and icon management for NOVA Desktop GTK4 + Libadwaita applications."""

from __future__ import annotations

from pathlib import Path
from typing import Optional

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gdk, Gio, Gtk

INSTALLED_CSS_PATH = Path("/usr/share/nova-desktop/apps/common/nova-glass.css")
LOCAL_CSS_PATH = Path(__file__).resolve().parent / "nova-glass.css"

ACCENT_COLORS = {
    "Blue": "#007AFF",
    "Purple": "#AF52DE",
    "Pink": "#FF2D55",
    "Red": "#FF3B30",
    "Orange": "#FF9500",
    "Yellow": "#FFCC00",
    "Green": "#34C759",
    "Graphite": "#8E8E93",
}

_css_provider: Optional[Gtk.CssProvider] = None


def get_css_path() -> Path:
    """Return the active nova-glass.css path (local dev tree or system install)."""
    if LOCAL_CSS_PATH.exists():
        return LOCAL_CSS_PATH
    return INSTALLED_CSS_PATH


def is_dark_mode() -> bool:
    """Detect whether Libadwaita or GNOME desktop prefers dark appearance."""
    style_mgr = Adw.StyleManager.get_default()
    if style_mgr.get_dark():
        return True
    try:
        settings = Gio.Settings.new("org.gnome.desktop.interface")
        return settings.get_string("color-scheme") == "prefer-dark"
    except Exception:
        return False


def set_color_scheme(mode: str) -> None:
    """Apply 'light', 'dark', or 'auto' color scheme to Adw and GNOME gsettings."""
    style_mgr = Adw.StyleManager.get_default()
    gsettings_val = "default"
    if mode == "dark":
        style_mgr.set_color_scheme(Adw.ColorScheme.FORCE_DARK)
        gsettings_val = "prefer-dark"
    elif mode == "light":
        style_mgr.set_color_scheme(Adw.ColorScheme.FORCE_LIGHT)
        gsettings_val = "prefer-light"
    else:
        style_mgr.set_color_scheme(Adw.ColorScheme.DEFAULT)
        gsettings_val = "default"

    try:
        settings = Gio.Settings.new("org.gnome.desktop.interface")
        settings.set_string("color-scheme", gsettings_val)
    except Exception:
        pass


def configure_icon_theme(display: Optional[Gdk.Display] = None) -> None:
    """Prefer Hatter-blue icon theme when available."""
    disp = display or Gdk.Display.get_default()
    if disp is None:
        return
    try:
        icon_theme = Gtk.IconTheme.get_for_display(disp)
        for search_dir in (
            "/usr/share/icons",
            str(Path.home() / ".local/share/icons"),
            str(Path.home() / ".icons"),
        ):
            if Path(search_dir, "Hatter-blue").exists():
                icon_theme.set_theme_name("Hatter-blue")
                return
    except Exception:
        pass


def apply_liquid_glass_css(
    display: Optional[Gdk.Display] = None,
    window: Optional[Gtk.Window] = None,
    tinted: bool = False,
) -> Gtk.CssProvider:
    """Load nova-glass.css onto the display and sync dark/tinted window classes."""
    global _css_provider
    disp = display or Gdk.Display.get_default()

    if _css_provider is None:
        _css_provider = Gtk.CssProvider()
        css_path = get_css_path()
        if css_path.exists():
            _css_provider.load_from_path(str(css_path))
        if disp is not None:
            Gtk.StyleContext.add_provider_for_display(
                disp,
                _css_provider,
                Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION,
            )

    configure_icon_theme(disp)

    if window is not None:
        window.add_css_class("nova-window")
        _sync_window_classes(window, tinted=tinted)
        style_mgr = Adw.StyleManager.get_default()
        style_mgr.connect("notify::dark", lambda *_: _sync_window_classes(window, tinted=tinted))

    return _css_provider


def _sync_window_classes(window: Gtk.Window, tinted: bool = False) -> None:
    if is_dark_mode():
        window.add_css_class("nova-dark")
    else:
        window.remove_css_class("nova-dark")
    if tinted:
        window.add_css_class("nova-tinted")
    else:
        window.remove_css_class("nova-tinted")
