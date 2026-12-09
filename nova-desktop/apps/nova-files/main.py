#!/usr/bin/env python3
"""NOVA Files — macOS 27 Finder 1:1 GTK4 + Libadwaita application."""

from __future__ import annotations

import sys
import threading
from dataclasses import dataclass, field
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
from gi.repository import Adw, Gdk, Gio, GLib, Gtk

from common import (
    build_sidebar_row,
    make_macos_headerbar,
    make_segmented_control,
    setup_nova_window,
)
from file_engine import (
    TRASH_FILES,
    FileItem,
    compute_sha256,
    create_folder,
    empty_trash,
    get_mounted_volumes,
    list_directory,
    move_to_trash,
)
from quick_look import QuickLookWindow


@dataclass
class FinderTab:
    path: Path
    history: List[Path] = field(default_factory=list)
    history_idx: int = -1


class FinderWindow(Adw.ApplicationWindow):
    """macOS 27 Finder window with sidebar, tabs, Icon/List/Miller Columns, Quick Look, Trash."""

    def __init__(self, app: Adw.Application, start_path: Optional[Path] = None) -> None:
        super().__init__(application=app)
        setup_nova_window(self, "Finder", width=1120, height=700)

        self._tabs: List[FinderTab] = []
        self._active_tab_idx = 0
        self._view_mode = "icons"  # "icons" | "list" | "columns"
        self._show_hidden = False
        self._search_query = ""
        self._selected_item: Optional[FileItem] = None
        self._current_items: List[FileItem] = []

        self._build_ui()
        self._setup_shortcuts()

        initial = start_path if start_path and start_path.exists() else Path.home()
        self._new_tab(initial)

    @property
    def _current_tab(self) -> FinderTab:
        return self._tabs[self._active_tab_idx]

    def _build_ui(self) -> None:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)

        # Headerbar controls
        self._back_btn = Gtk.Button(icon_name="go-previous-symbolic")
        self._back_btn.add_css_class("nova-subtle-btn")
        self._back_btn.connect("clicked", lambda *_: self._go_back())

        self._fwd_btn = Gtk.Button(icon_name="go-next-symbolic")
        self._fwd_btn.add_css_class("nova-subtle-btn")
        self._fwd_btn.connect("clicked", lambda *_: self._go_forward())

        nav_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4)
        nav_box.append(self._back_btn)
        nav_box.append(self._fwd_btn)

        self._title_label = Gtk.Label(label="Home")
        self._title_label.add_css_class("nova-title-section")

        view_seg = make_segmented_control(
            [("icons", "Icons"), ("list", "List"), ("columns", "Columns")],
            active_id="icons",
            on_change=self._set_view_mode,
        )

        ql_btn = Gtk.Button(icon_name="view-reveal-symbolic")
        ql_btn.set_tooltip_text("Quick Look (Space)")
        ql_btn.add_css_class("nova-subtle-btn")
        ql_btn.connect("clicked", lambda *_: self._open_quick_look())

        new_folder_btn = Gtk.Button(icon_name="folder-new-symbolic")
        new_folder_btn.set_tooltip_text("New Folder")
        new_folder_btn.add_css_class("nova-subtle-btn")
        new_folder_btn.connect("clicked", lambda *_: self._prompt_new_folder())

        trash_btn = Gtk.Button(icon_name="user-trash-symbolic")
        trash_btn.set_tooltip_text("Move Selected to Trash")
        trash_btn.add_css_class("nova-subtle-btn")
        trash_btn.connect("clicked", lambda *_: self._trash_selected())

        self._search_entry = Gtk.SearchEntry()
        self._search_entry.set_placeholder_text("Search")
        self._search_entry.add_css_class("nova-search")
        self._search_entry.set_size_request(180, -1)
        self._search_entry.connect("search-changed", self._on_search_changed)

        header = make_macos_headerbar(
            self,
            title_widget=self._title_label,
            start_widgets=[nav_box],
            end_widgets=[self._search_entry, trash_btn, new_folder_btn, ql_btn, view_seg],
        )
        outer.append(header)

        # Tab bar
        tab_strip = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
        tab_strip.add_css_class("nova-tab-bar")
        self._tab_buttons_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4)
        self._tab_buttons_box.set_hexpand(True)
        add_tab_btn = Gtk.Button(icon_name="tab-new-symbolic")
        add_tab_btn.add_css_class("nova-subtle-btn")
        add_tab_btn.set_tooltip_text("New Tab (Ctrl+T)")
        add_tab_btn.connect("clicked", lambda *_: self._new_tab(self._current_tab.path))
        tab_strip.append(self._tab_buttons_box)
        tab_strip.append(add_tab_btn)
        outer.append(tab_strip)

        # Main split: Sidebar + Content
        paned = Gtk.Paned(orientation=Gtk.Orientation.HORIZONTAL)
        paned.set_vexpand(True)
        paned.set_position(220)
        paned.set_shrink_start_child(False)
        paned.set_shrink_end_child(False)

        paned.set_start_child(self._build_sidebar())

        content_wrap = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        content_wrap.add_css_class("nova-content")

        # Trash banner (shown only when inside Trash)
        self._trash_banner = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self._trash_banner.set_margin_top(8)
        self._trash_banner.set_margin_start(14)
        self._trash_banner.set_margin_end(14)
        self._trash_banner.set_visible(False)
        t_lbl = Gtk.Label(label="Trash — Items here can be emptied permanently.", xalign=0.0)
        t_lbl.set_hexpand(True)
        t_lbl.add_css_class("nova-subtitle")
        empty_btn = Gtk.Button(label="Empty Trash")
        empty_btn.add_css_class("nova-subtle-btn")
        empty_btn.connect("clicked", lambda *_: self._empty_trash())
        self._trash_banner.append(t_lbl)
        self._trash_banner.append(empty_btn)
        content_wrap.append(self._trash_banner)

        self._view_container = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        self._view_container.set_vexpand(True)
        content_wrap.append(self._view_container)

        # Bottom Path Breadcrumb Bar
        self._pathbar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4)
        self._pathbar.add_css_class("nova-pathbar")
        content_wrap.append(self._pathbar)

        paned.set_end_child(content_wrap)
        outer.append(paned)

        self.set_content(outer)

    def _build_sidebar(self) -> Gtk.Widget:
        sidebar_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        sidebar_box.add_css_class("nova-sidebar")
        sidebar_box.set_size_request(210, -1)

        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)
        scroller.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)

        inner = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2)

        fav_lbl = Gtk.Label(label="Favorites", xalign=0.0)
        fav_lbl.add_css_class("nova-sidebar-section")
        inner.append(fav_lbl)

        self._sidebar_list = Gtk.ListBox()
        self._sidebar_list.add_css_class("nova-sidebar-list")
        self._sidebar_list.set_selection_mode(Gtk.SelectionMode.SINGLE)

        home = Path.home()
        favorites = [
            ("Home", "user-home", home),
            ("Desktop", "user-desktop", home / "Desktop"),
            ("Documents", "folder-documents", home / "Documents"),
            ("Downloads", "folder-download", home / "Downloads"),
            ("Pictures", "folder-pictures", home / "Pictures"),
            ("Music", "folder-music", home / "Music"),
            ("Applications", "applications-other", Path("/usr/share/applications")),
            ("Trash", "user-trash", TRASH_FILES),
        ]

        self._sidebar_paths: Dict[Gtk.ListBoxRow, Path] = {}
        for label, icon, path in favorites:
            row = build_sidebar_row(icon, label)
            self._sidebar_paths[row] = path
            self._sidebar_list.append(row)

        loc_lbl = Gtk.Label(label="Locations", xalign=0.0)
        loc_lbl.add_css_class("nova-sidebar-section")
        inner.append(self._sidebar_list)
        inner.append(loc_lbl)

        loc_list = Gtk.ListBox()
        loc_list.add_css_class("nova-sidebar-list")
        loc_list.set_selection_mode(Gtk.SelectionMode.NONE)

        root_row = build_sidebar_row("drive-harddisk", "Macintosh HD")
        self._sidebar_paths[root_row] = Path("/")
        loc_list.append(root_row)

        for name, mpath, icon in get_mounted_volumes():
            mrow = build_sidebar_row(icon, name)
            self._sidebar_paths[mrow] = mpath
            loc_list.append(mrow)

        self._sidebar_list.connect("row-activated", self._on_sidebar_row)
        loc_list.connect("row-activated", self._on_sidebar_row)

        inner.append(loc_list)
        scroller.set_child(inner)
        sidebar_box.append(scroller)
        return sidebar_box

    def _on_sidebar_row(self, _lb: Gtk.ListBox, row: Gtk.ListBoxRow) -> None:
        target = self._sidebar_paths.get(row)
        if target:
            if target == TRASH_FILES:
                TRASH_FILES.mkdir(parents=True, exist_ok=True)
            if target.exists():
                self._navigate(target)

    def _setup_shortcuts(self) -> None:
        ctrl = Gtk.EventControllerKey()
        ctrl.connect("key-pressed", self._on_key_pressed)
        self.add_controller(ctrl)

    def _on_key_pressed(self, _ctrl: Gtk.EventControllerKey, keyval: int, _keycode: int, state: Gdk.ModifierType) -> bool:
        ctrl_mod = bool(state & Gdk.ModifierType.CONTROL_MASK)
        if keyval == Gdk.KEY_space and not self._search_entry.has_focus():
            self._open_quick_look()
            return True
        if ctrl_mod and keyval == Gdk.KEY_t:
            self._new_tab(self._current_tab.path)
            return True
        if ctrl_mod and keyval == Gdk.KEY_w:
            self._close_tab(self._active_tab_idx)
            return True
        if ctrl_mod and keyval == Gdk.KEY_h:
            self._show_hidden = not self._show_hidden
            self._refresh()
            return True
        if keyval == Gdk.KEY_Delete:
            self._trash_selected()
            return True
        return False

    def _new_tab(self, path: Path) -> None:
        tab = FinderTab(path=path, history=[path], history_idx=0)
        self._tabs.append(tab)
        self._active_tab_idx = len(self._tabs) - 1
        self._refresh()

    def _close_tab(self, idx: int) -> None:
        if len(self._tabs) <= 1:
            return
        self._tabs.pop(idx)
        if self._active_tab_idx >= len(self._tabs):
            self._active_tab_idx = len(self._tabs) - 1
        self._refresh()

    def _switch_tab(self, idx: int) -> None:
        self._active_tab_idx = idx
        self._refresh()

    def _navigate(self, path: Path) -> None:
        tab = self._current_tab
        if tab.path == path:
            return
        tab.history = tab.history[: tab.history_idx + 1]
        tab.history.append(path)
        tab.history_idx = len(tab.history) - 1
        tab.path = path
        self._selected_item = None
        self._refresh()

    def _go_back(self) -> None:
        tab = self._current_tab
        if tab.history_idx > 0:
            tab.history_idx -= 1
            tab.path = tab.history[tab.history_idx]
            self._refresh()

    def _go_forward(self) -> None:
        tab = self._current_tab
        if tab.history_idx < len(tab.history) - 1:
            tab.history_idx += 1
            tab.path = tab.history[tab.history_idx]
            self._refresh()

    def _set_view_mode(self, mode: str) -> None:
        self._view_mode = mode
        self._refresh()

    def _on_search_changed(self, entry: Gtk.SearchEntry) -> None:
        self._search_query = entry.get_text()
        self._refresh()

    def _refresh(self) -> None:
        tab = self._current_tab
        self._back_btn.set_sensitive(tab.history_idx > 0)
        self._fwd_btn.set_sensitive(tab.history_idx < len(tab.history) - 1)
        self._title_label.set_text(tab.path.name or "/")
        self._trash_banner.set_visible(tab.path == TRASH_FILES)

        self._render_tabs()
        self._current_items = list_directory(tab.path, self._show_hidden, self._search_query)

        # Clear view container
        while child := self._view_container.get_first_child():
            self._view_container.remove(child)

        if self._view_mode == "icons":
            self._view_container.append(self._build_icon_view(self._current_items))
        elif self._view_mode == "list":
            self._view_container.append(self._build_list_view(self._current_items))
        else:
            self._view_container.append(self._build_miller_columns(tab.path))

        self._render_pathbar(tab.path, len(self._current_items))

    def _render_tabs(self) -> None:
        while child := self._tab_buttons_box.get_first_child():
            self._tab_buttons_box.remove(child)

        for idx, tab in enumerate(self._tabs):
            pill = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4)
            pill.add_css_class("nova-tab")
            if idx == self._active_tab_idx:
                pill.add_css_class("nova-tab-active")

            btn = Gtk.Button(label=tab.path.name or "/")
            btn.set_has_frame(False)
            btn.connect("clicked", lambda *_, i=idx: self._switch_tab(i))
            pill.append(btn)

            if len(self._tabs) > 1:
                close_b = Gtk.Button(label="×")
                close_b.set_has_frame(False)
                close_b.connect("clicked", lambda *_, i=idx: self._close_tab(i))
                pill.append(close_b)

            self._tab_buttons_box.append(pill)

    def _render_pathbar(self, path: Path, count: int) -> None:
        while child := self._pathbar.get_first_child():
            self._pathbar.remove(child)

        parts = path.parts
        accum = Path("/")
        for idx, part in enumerate(parts):
            accum = accum / part if idx > 0 else Path("/")
            target = accum
            b = Gtk.Button(label="Macintosh HD" if part == "/" else part)
            b.set_has_frame(False)
            b.connect("clicked", lambda *_, t=target: self._navigate(t))
            self._pathbar.append(b)
            if idx < len(parts) - 1:
                sep = Gtk.Label(label="›")
                sep.add_css_class("nova-caption")
                self._pathbar.append(sep)

        spacer = Gtk.Box()
        spacer.set_hexpand(True)
        self._pathbar.append(spacer)

        count_lbl = Gtk.Label(label=f"{count} items")
        count_lbl.add_css_class("nova-caption")
        self._pathbar.append(count_lbl)

    def _build_icon_view(self, items: List[FileItem]) -> Gtk.Widget:
        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)

        flow = Gtk.FlowBox()
        flow.set_valign(Gtk.Align.START)
        flow.set_max_children_per_line(12)
        flow.set_min_children_per_line(3)
        flow.set_row_spacing(14)
        flow.set_column_spacing(14)
        flow.set_margin_top(16)
        flow.set_margin_bottom(16)
        flow.set_margin_start(16)
        flow.set_margin_end(16)
        flow.set_selection_mode(Gtk.SelectionMode.SINGLE)

        item_map: Dict[Gtk.FlowBoxChild, FileItem] = {}
        for it in items:
            box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
            box.set_size_request(96, 92)
            img = Gtk.Image.new_from_icon_name(it.icon_name)
            img.set_pixel_size(52)
            lbl = Gtk.Label(label=it.name)
            lbl.set_max_width_chars(12)
            lbl.set_ellipsize(3)
            lbl.set_lines(2)
            lbl.set_wrap(True)
            lbl.set_justify(Gtk.Justification.CENTER)
            box.append(img)
            box.append(lbl)

            fbc = Gtk.FlowBoxChild()
            fbc.set_child(box)
            item_map[fbc] = it
            flow.append(fbc)

        flow.connect(
            "selected-children-changed",
            lambda f: setattr(
                self,
                "_selected_item",
                item_map.get(f.get_selected_children()[0]) if f.get_selected_children() else None,
            ),
        )
        flow.connect("child-activated", lambda _f, child: self._activate_item(item_map[child]))
        scroller.set_child(flow)
        return scroller

    def _build_list_view(self, items: List[FileItem]) -> Gtk.Widget:
        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)

        lb = Gtk.ListBox()
        lb.add_css_class("nova-sidebar-list")
        lb.set_selection_mode(Gtk.SelectionMode.SINGLE)

        row_map: Dict[Gtk.ListBoxRow, FileItem] = {}
        for it in items:
            row = Gtk.ListBoxRow()
            hbox = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
            hbox.set_margin_start(8)
            hbox.set_margin_end(8)

            img = Gtk.Image.new_from_icon_name(it.icon_name)
            img.set_pixel_size(18)
            name_lbl = Gtk.Label(label=it.name, xalign=0.0)
            name_lbl.set_hexpand(True)
            name_lbl.set_ellipsize(3)

            mod_lbl = Gtk.Label(label=it.modified_str, xalign=0.0)
            mod_lbl.add_css_class("nova-caption")
            mod_lbl.set_size_request(150, -1)

            size_lbl = Gtk.Label(label=it.size_str, xalign=1.0)
            size_lbl.add_css_class("nova-caption")
            size_lbl.set_size_request(80, -1)

            hbox.append(img)
            hbox.append(name_lbl)
            hbox.append(mod_lbl)
            hbox.append(size_lbl)
            row.set_child(hbox)
            row_map[row] = it
            lb.append(row)

        lb.connect("row-selected", lambda _l, r: setattr(self, "_selected_item", row_map.get(r) if r else None))
        lb.connect("row-activated", lambda _l, r: self._activate_item(row_map[r]))
        scroller.set_child(lb)
        return scroller

    def _build_miller_columns(self, current_path: Path) -> Gtk.Widget:
        hscroll = Gtk.ScrolledWindow()
        hscroll.set_vexpand(True)
        hscroll.set_policy(Gtk.PolicyType.AUTOMATIC, Gtk.PolicyType.NEVER)

        cols_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=0)

        # Show up to last 3 ancestor directories + current directory
        chain: List[Path] = []
        p = current_path
        for _ in range(3):
            chain.append(p)
            if p.parent == p:
                break
            p = p.parent
        chain.reverse()

        for col_path in chain:
            col_scroll = Gtk.ScrolledWindow()
            col_scroll.set_size_request(230, -1)
            col_scroll.set_vexpand(True)
            col_scroll.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)

            lb = Gtk.ListBox()
            lb.add_css_class("nova-sidebar-list")
            row_map: Dict[Gtk.ListBoxRow, FileItem] = {}

            for it in list_directory(col_path, self._show_hidden):
                row = build_sidebar_row(it.icon_name, it.name)
                row_map[row] = it
                lb.append(row)

            lb.connect("row-activated", lambda _l, r, rm=row_map: self._on_miller_click(rm[r]))
            col_scroll.set_child(lb)
            cols_box.append(col_scroll)
            cols_box.append(Gtk.Separator(orientation=Gtk.Orientation.VERTICAL))

        # Inspector pane on the right
        insp = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        insp.set_size_request(260, -1)
        insp.set_margin_top(20)
        insp.set_margin_start(16)
        insp.set_margin_end(16)

        target = self._selected_item
        if target is None:
            lbl = Gtk.Label(label="Select a file to inspect")
            lbl.add_css_class("nova-subtitle")
            insp.append(lbl)
        else:
            img = Gtk.Image.new_from_icon_name(target.icon_name)
            img.set_pixel_size(72)
            name_lbl = Gtk.Label(label=target.name)
            name_lbl.add_css_class("nova-title-section")
            name_lbl.set_wrap(True)
            meta_lbl = Gtk.Label(label=f"{target.size_str}\n{target.mime_type}\n{target.modified_str}")
            meta_lbl.add_css_class("nova-caption")
            meta_lbl.set_justify(Gtk.Justification.CENTER)

            sha_lbl = Gtk.Label(label="SHA-256: —")
            sha_lbl.add_css_class("nova-mono")
            sha_lbl.set_wrap(True)
            sha_lbl.set_selectable(True)

            sha_btn = Gtk.Button(label="Verify SHA-256")
            sha_btn.add_css_class("nova-subtle-btn")
            sha_btn.connect("clicked", lambda *_, p=target.path, l=sha_lbl: self._calc_sha_inline(p, l))

            insp.append(img)
            insp.append(name_lbl)
            insp.append(meta_lbl)
            insp.append(sha_btn)
            insp.append(sha_lbl)

        cols_box.append(insp)
        hscroll.set_child(cols_box)
        return hscroll

    def _on_miller_click(self, item: FileItem) -> None:
        self._selected_item = item
        if item.is_dir:
            self._navigate(item.path)
        else:
            self._refresh()

    def _calc_sha_inline(self, path: Path, label: Gtk.Label) -> None:
        label.set_text("Calculating...")
        threading.Thread(
            target=lambda: GLib.idle_add(label.set_text, compute_sha256(path)),
            daemon=True,
        ).start()

    def _activate_item(self, item: FileItem) -> None:
        if item.is_dir:
            self._navigate(item.path)
        else:
            try:
                Gio.AppInfo.launch_default_for_uri(item.path.as_uri(), None)
            except Exception:
                self._open_quick_look()

    def _open_quick_look(self) -> None:
        if self._selected_item is None:
            return
        ql = QuickLookWindow(self, self._selected_item)
        ql.present()

    def _prompt_new_folder(self) -> None:
        dialog = Adw.AlertDialog(
            heading="New Folder",
            body="Enter a name for the new folder:",
        )
        entry = Gtk.Entry()
        entry.set_text("untitled folder")
        dialog.set_extra_child(entry)
        dialog.add_response("cancel", "Cancel")
        dialog.add_response("create", "Create")
        dialog.set_response_appearance("create", Adw.ResponseAppearance.SUGGESTED)

        def on_resp(d: Adw.AlertDialog, resp: str) -> None:
            if resp == "create":
                name = entry.get_text().strip()
                if name:
                    create_folder(self._current_tab.path, name)
                    self._refresh()

        dialog.connect("response", on_resp)
        dialog.present(self)

    def _trash_selected(self) -> None:
        if self._selected_item is None:
            return
        move_to_trash(self._selected_item.path)
        self._selected_item = None
        self._refresh()

    def _empty_trash(self) -> None:
        empty_trash()
        self._refresh()


class NovaFilesApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(application_id="org.nova.Files", flags=Gio.ApplicationFlags.HANDLES_COMMAND_LINE)
        self._start_path: Optional[Path] = None

    def do_command_line(self, command_line: Gio.ApplicationCommandLine) -> int:
        args = command_line.get_arguments()
        if len(args) > 1:
            self._start_path = Path(args[1]).expanduser()
        self.activate()
        return 0

    def do_activate(self) -> None:
        win = FinderWindow(self, self._start_path)
        win.present()


def main() -> int:
    app = NovaFilesApp()
    return app.run(sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
