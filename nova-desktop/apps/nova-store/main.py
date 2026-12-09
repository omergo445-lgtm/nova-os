#!/usr/bin/env python3
"""NOVA App Store — macOS 27 App Store 1:1 GTK4 + Libadwaita application."""

from __future__ import annotations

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
from gi.repository import Adw, GLib, Gtk

from common import (
    build_sidebar_row,
    make_glass_card,
    make_macos_headerbar,
    make_segmented_control,
    setup_nova_window,
)
from store_backend import (
    StorePackage,
    build_install_command,
    build_remove_command,
    get_curated_with_status,
    list_updates,
    run_package_command,
    search_packages,
)


class StoreWindow(Adw.ApplicationWindow):
    """macOS 27 App Store supporting pacman, AUR yay, Flathub, and Extensions."""

    def __init__(self, app: Adw.Application) -> None:
        super().__init__(application=app)
        setup_nova_window(self, "App Store", width=1080, height=700)

        self._category = "Discover"
        self._source_filter = "all"
        self._query = ""

        self._build_ui()
        self._refresh_list()

    def _build_ui(self) -> None:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)

        self._search = Gtk.SearchEntry()
        self._search.set_placeholder_text("Search Arch, AUR, Flathub, Extensions...")
        self._search.add_css_class("nova-search")
        self._search.set_size_request(260, -1)
        self._search.connect("activate", self._on_search)

        src_seg = make_segmented_control(
            [("all", "All"), ("pacman", "Arch"), ("aur", "AUR"), ("flathub", "Flathub"), ("extension", "Extensions")],
            active_id="all",
            on_change=self._on_source_change,
        )

        header = make_macos_headerbar(
            self,
            title="App Store",
            start_widgets=[self._search],
            end_widgets=[src_seg],
        )
        outer.append(header)

        paned = Gtk.Paned(orientation=Gtk.Orientation.HORIZONTAL)
        paned.set_vexpand(True)
        paned.set_position(220)
        paned.set_shrink_start_child(False)
        paned.set_start_child(self._build_sidebar())

        content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        content.add_css_class("nova-content")

        self._hero = self._build_hero()
        content.append(self._hero)

        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)
        self._grid = Gtk.FlowBox()
        self._grid.set_valign(Gtk.Align.START)
        self._grid.set_max_children_per_line(3)
        self._grid.set_min_children_per_line(1)
        self._grid.set_row_spacing(12)
        self._grid.set_column_spacing(12)
        self._grid.set_margin_top(12)
        self._grid.set_margin_bottom(12)
        self._grid.set_margin_start(18)
        self._grid.set_margin_end(18)
        self._grid.set_selection_mode(Gtk.SelectionMode.NONE)
        scroller.set_child(self._grid)
        content.append(scroller)

        # Bottom install status bar
        self._status_bar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self._status_bar.add_css_class("nova-pathbar")
        self._status_lbl = Gtk.Label(label="Ready — pacman, AUR (yay), Flathub & Extensions", xalign=0.0, hexpand=True)
        self._status_lbl.add_css_class("nova-caption")
        self._status_bar.append(self._status_lbl)
        content.append(self._status_bar)

        paned.set_end_child(content)
        outer.append(paned)
        self.set_content(outer)

    def _build_sidebar(self) -> Gtk.Widget:
        sb = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        sb.add_css_class("nova-sidebar")
        sb.set_size_request(210, -1)

        lb = Gtk.ListBox()
        lb.add_css_class("nova-sidebar-list")
        lb.set_selection_mode(Gtk.SelectionMode.SINGLE)

        cats = [
            ("Discover", "starred-symbolic"),
            ("Create", "applications-graphics-symbolic"),
            ("Work", "x-office-document-symbolic"),
            ("Play", "applications-games-symbolic"),
            ("Develop", "utilities-terminal-symbolic"),
            ("Extensions", "preferences-desktop-effects-symbolic"),
            ("Updates", "software-update-available-symbolic"),
        ]
        self._row_cat: Dict[Gtk.ListBoxRow, str] = {}
        first_row: Optional[Gtk.ListBoxRow] = None
        for cat, icon in cats:
            row = build_sidebar_row(icon, cat)
            self._row_cat[row] = cat
            lb.append(row)
            if first_row is None:
                first_row = row

        if first_row:
            lb.select_row(first_row)
        lb.connect("row-selected", self._on_cat_selected)
        sb.append(lb)
        return sb

    def _build_hero(self) -> Gtk.Widget:
        hero = make_glass_card()
        hero.set_margin_top(14)
        hero.set_margin_start(18)
        hero.set_margin_end(18)
        title = Gtk.Label(label="Welcome to NOVA App Store", xalign=0.0)
        title.add_css_class("nova-title-large")
        sub = Gtk.Label(
            label="Install native Arch packages, AUR apps via yay, Flathub apps, and GNOME Shell Extensions in one place.",
            xalign=0.0,
        )
        sub.add_css_class("nova-subtitle")
        hero.append(title)
        hero.append(sub)
        return hero

    def _on_cat_selected(self, _lb: Gtk.ListBox, row: Optional[Gtk.ListBoxRow]) -> None:
        if row and row in self._row_cat:
            self._category = self._row_cat[row]
            self._hero.set_visible(self._category == "Discover" and not self._query)
            self._refresh_list()

    def _on_source_change(self, src: str) -> None:
        self._source_filter = src
        self._refresh_list()

    def _on_search(self, entry: Gtk.SearchEntry) -> None:
        self._query = entry.get_text().strip()
        self._hero.set_visible(self._category == "Discover" and not self._query)
        self._refresh_list()

    def _refresh_list(self) -> None:
        self._status_lbl.set_text("Loading packages...")

        def worker() -> None:
            if self._query:
                pkgs = search_packages(self._query, self._source_filter)
            elif self._category == "Updates":
                pkgs = list_updates()
            else:
                pkgs = get_curated_with_status()
                if self._category != "Discover":
                    pkgs = [p for p in pkgs if p.category == self._category]
                if self._source_filter != "all":
                    pkgs = [p for p in pkgs if p.source == self._source_filter]
            GLib.idle_add(self._render_packages, pkgs)

        threading.Thread(target=worker, daemon=True).start()

    def _render_packages(self, pkgs: List[StorePackage]) -> None:
        while child := self._grid.get_first_child():
            self._grid.remove(child)

        if not pkgs:
            lbl = Gtk.Label(label="No packages found." if self._category != "Updates" else "Everything is up to date.")
            lbl.add_css_class("nova-subtitle")
            self._grid.append(lbl)
            self._status_lbl.set_text("0 items")
            return

        for pkg in pkgs:
            card = make_glass_card()
            card.set_size_request(290, 118)

            top = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
            icon = Gtk.Image.new_from_icon_name(pkg.icon_name)
            icon.set_pixel_size(42)
            top.append(icon)

            info = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2, hexpand=True)
            name_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
            n_lbl = Gtk.Label(label=pkg.name, xalign=0.0)
            n_lbl.add_css_class("nova-title-section")
            n_lbl.set_ellipsize(3)
            badge = Gtk.Label(label=pkg.source.upper())
            badge.add_css_class("nova-badge")
            name_row.append(n_lbl)
            name_row.append(badge)
            info.append(name_row)

            sum_lbl = Gtk.Label(label=pkg.summary, xalign=0.0)
            sum_lbl.add_css_class("nova-caption")
            sum_lbl.set_ellipsize(3)
            sum_lbl.set_lines(2)
            sum_lbl.set_wrap(True)
            info.append(sum_lbl)
            top.append(info)

            card.append(top)

            actions = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
            actions.set_halign(Gtk.Align.END)

            if pkg.installed:
                btn = Gtk.Button(label="Remove")
                btn.add_css_class("nova-subtle-btn")
                btn.connect("clicked", lambda *_, p=pkg, b=btn: self._run_action(p, remove=True, btn=b))
            else:
                btn = Gtk.Button(label="Get")
                btn.add_css_class("nova-accent-btn")
                btn.add_css_class("nova-pill")
                btn.connect("clicked", lambda *_, p=pkg, b=btn: self._run_action(p, remove=False, btn=b))

            actions.append(btn)
            card.append(actions)
            self._grid.append(card)

        self._status_lbl.set_text(f"Showing {len(pkgs)} packages")

    def _run_action(self, pkg: StorePackage, remove: bool, btn: Gtk.Button) -> None:
        cmd = build_remove_command(pkg) if remove else build_install_command(pkg)
        if not cmd:
            self._status_lbl.set_text(f"No helper installed for {pkg.source} ({pkg.pkg_name})")
            return

        btn.set_sensitive(False)
        btn.set_label("Removing..." if remove else "Installing...")
        self._status_lbl.set_text(f"Running: {' '.join(cmd)}")

        def worker() -> None:
            def on_log(line: str) -> None:
                GLib.idle_add(self._status_lbl.set_text, line[:120])

            def on_done(ok: bool) -> None:
                GLib.idle_add(self._on_action_done, pkg, remove, ok)

            run_package_command(cmd, on_log, on_done)

        threading.Thread(target=worker, daemon=True).start()

    def _on_action_done(self, pkg: StorePackage, remove: bool, ok: bool) -> None:
        self._status_lbl.set_text(
            f"{'Removed' if remove else 'Installed'} {pkg.name}" if ok else f"Action failed for {pkg.name}"
        )
        self._refresh_list()


class NovaStoreApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(application_id="org.nova.Store")

    def do_activate(self) -> None:
        win = StoreWindow(self)
        win.present()


def main() -> int:
    app = NovaStoreApp()
    return app.run(sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
