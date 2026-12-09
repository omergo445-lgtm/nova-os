#!/usr/bin/env python3
"""NOVA Settings — macOS 27 System Settings 1:1 GTK4 + Libadwaita application."""

from __future__ import annotations

import json
import os
import platform
import subprocess
import sys
import threading
from pathlib import Path
from typing import Dict, List, Optional

APPS_ROOT = Path(__file__).resolve().parent.parent
if str(APPS_ROOT) not in sys.path:
    sys.path.insert(0, str(APPS_ROOT))
if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gio, GLib, Gtk

from common import (
    ACCENT_COLORS,
    build_sidebar_row,
    configure_icon_theme,
    make_glass_card,
    make_macos_headerbar,
    make_segmented_control,
    set_color_scheme,
    setup_nova_window,
)
from wallpaper_service import (
    WallpaperItem,
    apply_wallpaper,
    download_to_cache,
    fetch_bing_daily,
    fetch_wallhaven_4k,
    get_curated_wallpapers,
)

CONFIG_PATH = Path.home() / ".config" / "nova-desktop" / "settings.json"


def _load_prefs() -> dict:
    if CONFIG_PATH.exists():
        try:
            return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "appearance": "auto",
        "accent": "Blue",
        "glass_variant": "clear",
        "hatter_blue": True,
        "sync_wallpaper_accent": True,
        "dock_size": 48,
        "dock_magnification": True,
        "dock_autohide": False,
    }


def _save_prefs(prefs: dict) -> None:
    CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(prefs, indent=2), encoding="utf-8")


class SettingsWindow(Adw.ApplicationWindow):
    """macOS 27 System Settings 1:1."""

    def __init__(self, app: Adw.Application, initial_pane: str = "wallpaper") -> None:
        super().__init__(application=app)
        setup_nova_window(self, "System Settings", width=980, height=680)
        self._prefs = _load_prefs()
        self._wp_source = "curated"
        self._wp_status_lbl: Optional[Gtk.Label] = None
        self._wp_grid: Optional[Gtk.FlowBox] = None
        self._wp_preview_lbl: Optional[Gtk.Label] = None

        self._build_ui()
        self._select_pane(initial_pane)

    def _build_ui(self) -> None:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        self._pane_title = Gtk.Label(label="Wallpaper")
        self._pane_title.add_css_class("nova-title-section")

        header = make_macos_headerbar(self, title_widget=self._pane_title)
        outer.append(header)

        paned = Gtk.Paned(orientation=Gtk.Orientation.HORIZONTAL)
        paned.set_vexpand(True)
        paned.set_position(250)
        paned.set_shrink_start_child(False)

        paned.set_start_child(self._build_sidebar())

        self._stack = Gtk.Stack()
        self._stack.add_css_class("nova-content")
        self._stack.set_transition_type(Gtk.StackTransitionType.CROSSFADE)

        self._stack.add_named(self._build_appearance_pane(), "appearance")
        self._stack.add_named(self._build_wallpaper_pane(), "wallpaper")
        self._stack.add_named(self._build_dock_pane(), "dock")
        self._stack.add_named(self._build_network_pane(), "network")
        self._stack.add_named(self._build_sound_display_pane(), "displays")
        self._stack.add_named(self._build_about_pane(), "about")

        paned.set_end_child(self._stack)
        outer.append(paned)
        self.set_content(outer)

    def _build_sidebar(self) -> Gtk.Widget:
        sb = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        sb.add_css_class("nova-sidebar")
        sb.set_size_request(240, -1)

        # User profile card
        profile = make_glass_card()
        profile.set_margin_top(10)
        profile.set_margin_start(10)
        profile.set_margin_end(10)
        p_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        avatar = Gtk.Image.new_from_icon_name("avatar-default-symbolic")
        avatar.set_pixel_size(34)
        p_txt = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2)
        u_name = Gtk.Label(label=os.environ.get("USER", "Mac User"), xalign=0.0)
        u_name.add_css_class("nova-title-section")
        u_sub = Gtk.Label(label="NOVA Account", xalign=0.0)
        u_sub.add_css_class("nova-caption")
        p_txt.append(u_name)
        p_txt.append(u_sub)
        p_row.append(avatar)
        p_row.append(p_txt)
        profile.append(p_row)
        sb.append(profile)

        self._sidebar_list = Gtk.ListBox()
        self._sidebar_list.add_css_class("nova-sidebar-list")
        self._sidebar_list.set_selection_mode(Gtk.SelectionMode.SINGLE)

        panes = [
            ("network", "network-wireless-symbolic", "Wi-Fi & Network"),
            ("appearance", "applications-graphics-symbolic", "Appearance"),
            ("wallpaper", "preferences-desktop-wallpaper-symbolic", "Wallpaper"),
            ("dock", "view-app-grid-symbolic", "Desktop & Dock"),
            ("displays", "video-display-symbolic", "Displays & Sound"),
            ("about", "help-about-symbolic", "General & About"),
        ]
        self._pane_rows: Dict[str, Gtk.ListBoxRow] = {}
        self._row_to_pane: Dict[Gtk.ListBoxRow, str] = {}

        for pid, icon, label in panes:
            row = build_sidebar_row(icon, label)
            self._pane_rows[pid] = row
            self._row_to_pane[row] = pid
            self._sidebar_list.append(row)

        self._sidebar_list.connect("row-selected", self._on_sidebar_selected)

        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)
        scroller.set_child(self._sidebar_list)
        sb.append(scroller)
        return sb

    def _on_sidebar_selected(self, _lb: Gtk.ListBox, row: Optional[Gtk.ListBoxRow]) -> None:
        if row and row in self._row_to_pane:
            pid = self._row_to_pane[row]
            self._stack.set_visible_child_name(pid)
            titles = {
                "network": "Wi-Fi & Network",
                "appearance": "Appearance",
                "wallpaper": "Wallpaper",
                "dock": "Desktop & Dock",
                "displays": "Displays & Sound",
                "about": "General & About",
            }
            self._pane_title.set_text(titles.get(pid, "System Settings"))

    def _select_pane(self, pane_id: str) -> None:
        row = self._pane_rows.get(pane_id)
        if row:
            self._sidebar_list.select_row(row)
            self._stack.set_visible_child_name(pane_id)

    def _build_appearance_pane(self) -> Gtk.Widget:
        scroller = Gtk.ScrolledWindow()
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        box.set_margin_top(20)
        box.set_margin_bottom(20)
        box.set_margin_start(24)
        box.set_margin_end(24)

        # Light / Dark / Auto
        c1 = make_glass_card()
        c1.append(Gtk.Label(label="Appearance", xalign=0.0, css_classes=["nova-title-section"]))
        c1.append(
            make_segmented_control(
                [("light", "Light"), ("dark", "Dark"), ("auto", "Auto")],
                active_id=self._prefs.get("appearance", "auto"),
                on_change=self._on_appearance_change,
            )
        )
        box.append(c1)

        # Accent Colors
        c2 = make_glass_card()
        c2.append(Gtk.Label(label="Accent Color", xalign=0.0, css_classes=["nova-title-section"]))
        swatches = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        group_btn: Optional[Gtk.ToggleButton] = None
        for name, hex_val in ACCENT_COLORS.items():
            b = Gtk.ToggleButton()
            b.add_css_class("nova-swatch")
            b.set_tooltip_text(name)
            prov = Gtk.CssProvider()
            prov.load_from_string(f"button.nova-swatch {{ background-color: {hex_val}; }}")
            b.get_style_context().add_provider(prov, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
            if group_btn is not None:
                b.set_group(group_btn)
            else:
                group_btn = b
            if self._prefs.get("accent") == name:
                b.set_active(True)
            b.connect("toggled", lambda btn, n=name: self._on_accent_change(n) if btn.get_active() else None)
            swatches.append(b)
        c2.append(swatches)
        box.append(c2)

        # Liquid Glass & Hatter Blue
        c3 = make_glass_card()
        c3.append(Gtk.Label(label="Liquid Glass & Icon Theme", xalign=0.0, css_classes=["nova-title-section"]))

        row_glass = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        row_glass.append(Gtk.Label(label="Liquid Glass Material", xalign=0.0, hexpand=True))
        row_glass.append(
            make_segmented_control(
                [("clear", "Clear"), ("tinted", "Tinted")],
                active_id=self._prefs.get("glass_variant", "clear"),
                on_change=self._on_glass_variant,
            )
        )
        c3.append(row_glass)

        row_hatter = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        hatter_lbl = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2, hexpand=True)
        hatter_lbl.append(Gtk.Label(label="Hatter Blue Icon Theme", xalign=0.0))
        hatter_lbl.append(Gtk.Label(label="Use macOS-style Hatter-Blue squircle icons", xalign=0.0, css_classes=["nova-caption"]))
        hatter_sw = Gtk.Switch(valign=Gtk.Align.CENTER)
        hatter_sw.set_active(bool(self._prefs.get("hatter_blue", True)))
        hatter_sw.connect("notify::active", self._on_hatter_toggle)
        row_hatter.append(hatter_lbl)
        row_hatter.append(hatter_sw)
        c3.append(row_hatter)

        row_sync = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        row_sync.append(Gtk.Label(label="Sync Wallpaper Light/Dark/Accent", xalign=0.0, hexpand=True))
        sync_sw = Gtk.Switch(valign=Gtk.Align.CENTER)
        sync_sw.set_active(bool(self._prefs.get("sync_wallpaper_accent", True)))
        sync_sw.connect("notify::active", lambda sw, *_: self._set_pref("sync_wallpaper_accent", sw.get_active()))
        row_sync.append(sync_sw)
        c3.append(row_sync)

        box.append(c3)
        scroller.set_child(box)
        return scroller

    def _build_wallpaper_pane(self) -> Gtk.Widget:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        outer.set_margin_top(16)
        outer.set_margin_bottom(16)
        outer.set_margin_start(20)
        outer.set_margin_end(20)

        # Header controls: Curated / Wallhaven 4K / Bing Daily + Search
        top_bar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        seg = make_segmented_control(
            [("curated", "macOS Dynamic"), ("wallhaven", "Wallhaven 4K"), ("bing", "Bing Daily")],
            active_id="curated",
            on_change=self._switch_wp_source,
        )
        top_bar.append(seg)

        self._wp_search = Gtk.SearchEntry()
        self._wp_search.set_placeholder_text("Search Wallhaven 4K...")
        self._wp_search.add_css_class("nova-search")
        self._wp_search.set_hexpand(True)
        self._wp_search.connect("activate", lambda *_: self._load_wallpapers("wallhaven", self._wp_search.get_text()))
        top_bar.append(self._wp_search)

        outer.append(top_bar)

        # Status / active wallpaper banner
        status_card = make_glass_card()
        s_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self._wp_preview_lbl = Gtk.Label(label="Active: macOS 27 Tahoe", xalign=0.0, hexpand=True)
        self._wp_preview_lbl.add_css_class("nova-title-section")
        self._wp_status_lbl = Gtk.Label(label="Ready", xalign=1.0)
        self._wp_status_lbl.add_css_class("nova-caption")
        s_row.append(self._wp_preview_lbl)
        s_row.append(self._wp_status_lbl)
        status_card.append(s_row)
        outer.append(status_card)

        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)
        self._wp_grid = Gtk.FlowBox()
        self._wp_grid.set_valign(Gtk.Align.START)
        self._wp_grid.set_max_children_per_line(4)
        self._wp_grid.set_min_children_per_line(2)
        self._wp_grid.set_row_spacing(12)
        self._wp_grid.set_column_spacing(12)
        self._wp_grid.set_selection_mode(Gtk.SelectionMode.NONE)
        scroller.set_child(self._wp_grid)
        outer.append(scroller)

        self._load_wallpapers("curated")
        return outer

    def _switch_wp_source(self, source: str) -> None:
        self._wp_source = source
        self._load_wallpapers(source, self._wp_search.get_text())

    def _load_wallpapers(self, source: str, query: str = "") -> None:
        if self._wp_status_lbl:
            self._wp_status_lbl.set_text(f"Loading {source}...")

        def worker() -> None:
            try:
                if source == "wallhaven":
                    items = fetch_wallhaven_4k(query or "landscape")
                elif source == "bing":
                    items = fetch_bing_daily(8)
                else:
                    items = get_curated_wallpapers()
                GLib.idle_add(self._render_wallpaper_grid, items, f"{len(items)} wallpapers")
            except Exception as exc:
                GLib.idle_add(self._render_wallpaper_grid, get_curated_wallpapers(), f"Offline fallback ({exc})")

        threading.Thread(target=worker, daemon=True).start()

    def _render_wallpaper_grid(self, items: List[WallpaperItem], status: str) -> None:
        if self._wp_status_lbl:
            self._wp_status_lbl.set_text(status)
        if not self._wp_grid:
            return
        while child := self._wp_grid.get_first_child():
            self._wp_grid.remove(child)

        for wp in items:
            card = make_glass_card()
            card.set_size_request(200, 150)

            pic = Gtk.Picture()
            pic.set_size_request(184, 104)
            pic.set_can_shrink(True)
            pic.set_content_fit(Gtk.ContentFit.COVER)
            if wp.local_path and wp.local_path.exists():
                pic.set_filename(str(wp.local_path))
            else:
                self._async_load_thumb(wp, pic)

            title = Gtk.Label(label=wp.title, xalign=0.0)
            title.set_ellipsize(3)
            title.add_css_class("nova-caption")

            apply_btn = Gtk.Button(label="Set Wallpaper")
            apply_btn.add_css_class("nova-subtle-btn")
            apply_btn.connect("clicked", lambda *_, item=wp: self._apply_wp(item))

            card.append(pic)
            card.append(title)
            card.append(apply_btn)
            self._wp_grid.append(card)

    def _async_load_thumb(self, wp: WallpaperItem, pic: Gtk.Picture) -> None:
        def worker() -> None:
            try:
                p = download_to_cache(wp.thumb_url, f"thumb_{wp.id}.jpg")
                GLib.idle_add(pic.set_filename, str(p))
            except Exception:
                pass

        threading.Thread(target=worker, daemon=True).start()

    def _apply_wp(self, wp: WallpaperItem) -> None:
        if self._wp_status_lbl:
            self._wp_status_lbl.set_text(f"Downloading & applying {wp.title}...")

        def worker() -> None:
            try:
                apply_wallpaper(wp)
                GLib.idle_add(self._on_wp_applied, wp)
            except Exception as exc:
                GLib.idle_add(self._wp_status_lbl.set_text, f"Error: {exc}")

        threading.Thread(target=worker, daemon=True).start()

    def _on_wp_applied(self, wp: WallpaperItem) -> None:
        if self._wp_preview_lbl:
            self._wp_preview_lbl.set_text(f"Active: {wp.title} ({wp.resolution})")
        if self._wp_status_lbl:
            self._wp_status_lbl.set_text("Applied")

    def _build_dock_pane(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
        box.set_margin_top(20)
        box.set_margin_start(24)
        box.set_margin_end(24)

        card = make_glass_card()
        card.append(Gtk.Label(label="Dock & Menu Bar", xalign=0.0, css_classes=["nova-title-section"]))

        size_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        size_row.append(Gtk.Label(label="Dock Icon Size", xalign=0.0, hexpand=True))
        scale = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 32, 72, 2)
        scale.set_value(self._prefs.get("dock_size", 48))
        scale.set_size_request(200, -1)
        scale.connect("value-changed", lambda s: self._set_pref("dock_size", int(s.get_value())))
        size_row.append(scale)
        card.append(size_row)

        for key, label in (
            ("dock_magnification", "Icon Magnification on Hover"),
            ("dock_autohide", "Automatically hide and show the Dock"),
        ):
            r = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
            r.append(Gtk.Label(label=label, xalign=0.0, hexpand=True))
            sw = Gtk.Switch(valign=Gtk.Align.CENTER)
            sw.set_active(bool(self._prefs.get(key, False)))
            sw.connect("notify::active", lambda s, *_, k=key: self._set_pref(k, s.get_active()))
            r.append(sw)
            card.append(r)

        box.append(card)
        return box

    def _build_network_pane(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
        box.set_margin_top(20)
        box.set_margin_start(24)
        box.set_margin_end(24)

        card = make_glass_card()
        card.append(Gtk.Label(label="Network Status", xalign=0.0, css_classes=["nova-title-section"]))
        nm = Gio.NetworkMonitor.get_default()
        connected = nm.get_network_available()
        lbl = Gtk.Label(
            label="Connected to Network" if connected else "No Active Network Connection",
            xalign=0.0,
        )
        lbl.add_css_class("nova-subtitle")
        card.append(lbl)
        box.append(card)
        return box

    def _build_sound_display_pane(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
        box.set_margin_top(20)
        box.set_margin_start(24)
        box.set_margin_end(24)

        card = make_glass_card()
        card.append(Gtk.Label(label="Sound Output", xalign=0.0, css_classes=["nova-title-section"]))
        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        row.append(Gtk.Label(label="Output Volume", xalign=0.0, hexpand=True))
        vol = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0, 100, 2)
        vol.set_value(75)
        vol.set_size_request(220, -1)
        vol.connect("value-changed", lambda s: self._set_volume(int(s.get_value())))
        row.append(vol)
        card.append(row)
        box.append(card)
        return box

    def _build_about_pane(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
        box.set_margin_top(20)
        box.set_margin_start(24)
        box.set_margin_end(24)

        card = make_glass_card()
        card.append(Gtk.Label(label="NOVA OS — macOS 27 Tahoe Edition", xalign=0.0, css_classes=["nova-title-large"]))
        info_lines = [
            f"Host: {platform.node()}",
            f"Kernel: {platform.system()} {platform.release()} ({platform.machine()})",
            f"GTK4 / Libadwaita: {Gtk.get_major_version()}.{Gtk.get_minor_version()} / {Adw.get_major_version()}.{Adw.get_minor_version()}",
            "Desktop Shell: NOVA GNOME Shell Fork (Liquid Glass)",
            "Icon Theme: Hatter-Blue",
        ]
        for line in info_lines:
            l = Gtk.Label(label=line, xalign=0.0)
            l.add_css_class("nova-subtitle")
            card.append(l)
        box.append(card)
        return box

    def _on_appearance_change(self, mode: str) -> None:
        self._set_pref("appearance", mode)
        set_color_scheme(mode)

    def _on_accent_change(self, name: str) -> None:
        self._set_pref("accent", name)

    def _on_glass_variant(self, variant: str) -> None:
        self._set_pref("glass_variant", variant)
        if variant == "tinted":
            self.add_css_class("nova-tinted")
        else:
            self.remove_css_class("nova-tinted")

    def _on_hatter_toggle(self, sw: Gtk.Switch, _pspec: object) -> None:
        enabled = sw.get_active()
        self._set_pref("hatter_blue", enabled)
        try:
            g = Gio.Settings.new("org.gnome.desktop.interface")
            g.set_string("icon-theme", "Hatter-Blue" if enabled else "Adwaita")
        except Exception:
            pass
        configure_icon_theme()

    def _set_volume(self, pct: int) -> None:
        try:
            subprocess.Popen(["wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", f"{pct}%"])
        except Exception:
            pass

    def _set_pref(self, key: str, value: object) -> None:
        self._prefs[key] = value
        _save_prefs(self._prefs)


class NovaSettingsApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(application_id="org.nova.Settings", flags=Gio.ApplicationFlags.HANDLES_COMMAND_LINE)
        self._pane = "wallpaper"

    def do_command_line(self, command_line: Gio.ApplicationCommandLine) -> int:
        args = command_line.get_arguments()
        if len(args) > 1:
            self._pane = args[1]
        self.activate()
        return 0

    def do_activate(self) -> None:
        win = SettingsWindow(self, initial_pane=self._pane)
        win.present()


def main() -> int:
    app = NovaSettingsApp()
    return app.run(sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
