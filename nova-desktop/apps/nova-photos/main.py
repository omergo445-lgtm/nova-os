#!/usr/bin/env python3
"""Nova Photos — macOS 27 Liquid Glass Photos app for NOVA OS (GTK4 + Libadwaita)."""

from __future__ import annotations

import json
import mimetypes
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
gi.require_version("GdkPixbuf", "2.0")
from gi.repository import Adw, Gdk, GdkPixbuf, Gio, GLib, Gtk  # noqa: E402

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tiff", ".tif", ".avif", ".heic"}
VIDEO_EXTS = {".mp4", ".mov", ".mkv", ".webm", ".m4v"}
ALL_MEDIA_EXTS = IMAGE_EXTS | VIDEO_EXTS

STATE_DIR = Path.home() / ".local" / "share" / "nova-photos"
STATE_FILE = STATE_DIR / "state.json"

FALLBACK_CSS = """
window, .background {
    background-color: rgba(28, 28, 32, 0.94);
    color: rgba(255, 255, 255, 0.94);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, sans-serif;
}
.nova-sidebar {
    background-color: rgba(38, 38, 42, 0.65);
    border-right: 1px solid rgba(255, 255, 255, 0.10);
}
.nova-traffic-lights {
    padding: 0 6px;
}
.nova-traffic-dot {
    min-width: 12px;
    min-height: 12px;
    border-radius: 999px;
    padding: 0;
    margin: 0;
    border: 0.5px solid rgba(0, 0, 0, 0.25);
}
.nova-dot-close { background-color: #FF5F57; }
.nova-dot-min { background-color: #FEBC2E; }
.nova-dot-max { background-color: #28C840; }
.nova-segmented {
    background-color: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
    padding: 2px;
    border: 0.5px solid rgba(255, 255, 255, 0.14);
}
.nova-segmented button {
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 12px;
    font-weight: 500;
    min-height: 24px;
    background: transparent;
    border: none;
}
.nova-segmented button:checked {
    background-color: rgba(255, 255, 255, 0.18);
    color: #ffffff;
}
.nova-photo-tile {
    border-radius: 10px;
    background-color: rgba(255, 255, 255, 0.04);
    border: 0.5px solid rgba(255, 255, 255, 0.10);
    padding: 0;
    transition: transform 150ms ease, border-color 150ms ease;
}
.nova-photo-tile:hover {
    border-color: rgba(10, 132, 255, 0.85);
}
.nova-fav-badge {
    background-color: rgba(0, 0, 0, 0.55);
    color: #FF453A;
    border-radius: 999px;
    min-width: 26px;
    min-height: 26px;
    padding: 0;
}
.nova-lightbox-bg {
    background-color: rgba(14, 14, 18, 0.98);
}
.nova-glass-pill {
    background-color: rgba(44, 44, 48, 0.78);
    border: 0.5px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    padding: 4px 10px;
}
.nova-sidebar-header {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: rgba(235, 235, 245, 0.50);
    margin: 12px 12px 4px 12px;
}
"""


def load_nova_css() -> None:
    """Load shared nova-glass.css if available, plus app-specific styling."""
    display = Gdk.Display.get_default()
    if display is None:
        return

    candidates = [
        Path(__file__).resolve().parent.parent / "common" / "nova-glass.css",
        Path("/usr/share/nova-desktop/apps/common/nova-glass.css"),
        Path("/usr/share/nova-desktop/common/nova-glass.css"),
    ]
    for path in candidates:
        if path.is_file():
            shared = Gtk.CssProvider()
            shared.load_from_path(str(path))
            Gtk.StyleContext.add_provider_for_display(
                display, shared, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
            )
            break

    app_css = Gtk.CssProvider()
    app_css.load_from_data(FALLBACK_CSS.encode("utf-8"))
    Gtk.StyleContext.add_provider_for_display(
        display, app_css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION + 1
    )


def make_traffic_lights(window: Gtk.Window) -> Gtk.Box:
    """Build macOS-style traffic light window controls."""
    box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
    box.add_css_class("nova-traffic-lights")
    box.set_valign(Gtk.Align.CENTER)

    for css_cls, tooltip, cb in [
        ("nova-dot-close", "Close", lambda *_: window.close()),
        ("nova-dot-min", "Minimize", lambda *_: window.minimize()),
        (
            "nova-dot-max",
            "Zoom",
            lambda *_: window.unmaximize() if window.is_maximized() else window.maximize(),
        ),
    ]:
        btn = Gtk.Button()
        btn.add_css_class("nova-traffic-dot")
        btn.add_css_class(css_cls)
        btn.set_tooltip_text(tooltip)
        btn.connect("clicked", cb)
        box.append(btn)

    return box


class PhotoItem:
    """Represents a single media item in the library."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self.name = path.name
        self.ext = path.suffix.lower()
        self.is_video = self.ext in VIDEO_EXTS
        try:
            st = path.stat()
            self.mtime = st.st_mtime
            self.size_bytes = st.st_size
        except OSError:
            self.mtime = 0.0
            self.size_bytes = 0
        self.dt = datetime.fromtimestamp(self.mtime) if self.mtime else datetime.now()
        self.is_screenshot = (
            "screenshot" in str(path).lower() or "novacapture" in self.name.lower()
        )


class NovaPhotosWindow(Adw.ApplicationWindow):
    """Main macOS 27 Photos window."""

    def __init__(self, app: Adw.Application, initial_paths: Optional[List[Path]] = None) -> None:
        super().__init__(application=app, title="Photos")
        self.set_default_size(1180, 760)
        self.set_icon_name("multimedia-photo-viewer")

        self.executor = ThreadPoolExecutor(max_workers=4)
        self.thumb_cache: Dict[str, Gdk.Texture] = {}
        self.all_items: List[PhotoItem] = []
        self.filtered_items: List[PhotoItem] = []
        self.current_filter = "library"
        self.current_grouping = "all"
        self.search_query = ""
        self.thumb_size = 164
        self.lightbox_index = -1
        self.lightbox_rotation = 0
        self.lightbox_zoom = 1.0

        self.state = self._load_state()
        self.favorites: set[str] = set(self.state.get("favorites", []))
        self.trashed: set[str] = set(self.state.get("trashed", []))
        self.extra_folders: List[str] = list(self.state.get("folders", []))

        self._build_ui()
        self._setup_shortcuts()
        self._scan_library(initial_paths)

    def _load_state(self) -> dict:
        if STATE_FILE.is_file():
            try:
                return json.loads(STATE_FILE.read_text(encoding="utf-8"))
            except Exception:
                pass
        return {"favorites": [], "trashed": [], "folders": []}

    def _save_state(self) -> None:
        try:
            STATE_DIR.mkdir(parents=True, exist_ok=True)
            STATE_FILE.write_text(
                json.dumps(
                    {
                        "favorites": sorted(self.favorites),
                        "trashed": sorted(self.trashed),
                        "folders": self.extra_folders,
                    },
                    indent=2,
                ),
                encoding="utf-8",
            )
        except OSError:
            pass

    def _build_ui(self) -> None:
        self.root_stack = Gtk.Stack()
        self.root_stack.set_transition_type(Gtk.StackTransitionType.CROSSFADE)
        self.set_content(self.root_stack)

        # --- Page 1: Library Split View ---
        self.split_view = Adw.OverlaySplitView()
        self.split_view.set_min_sidebar_width(210)
        self.split_view.set_max_sidebar_width(260)
        self.root_stack.add_named(self.split_view, "library")

        # Sidebar
        sidebar_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        sidebar_box.add_css_class("nova-sidebar")

        sidebar_header = Adw.HeaderBar()
        sidebar_header.set_show_start_title_buttons(False)
        sidebar_header.set_show_end_title_buttons(False)
        sidebar_header.set_show_title(False)
        sidebar_header.pack_start(make_traffic_lights(self))
        sidebar_box.append(sidebar_header)

        sidebar_scroll = Gtk.ScrolledWindow()
        sidebar_scroll.set_vexpand(True)
        sidebar_scroll.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)

        self.sidebar_list = Gtk.ListBox()
        self.sidebar_list.add_css_class("navigation-sidebar")
        self.sidebar_list.set_selection_mode(Gtk.SelectionMode.SINGLE)
        self.sidebar_list.connect("row-selected", self._on_sidebar_selected)

        self._populate_sidebar()
        sidebar_scroll.set_child(self.sidebar_list)
        sidebar_box.append(sidebar_scroll)
        self.split_view.set_sidebar(sidebar_box)

        # Main Content
        content_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)

        header = Adw.HeaderBar()
        header.set_show_start_title_buttons(False)
        header.set_show_end_title_buttons(False)

        toggle_sidebar_btn = Gtk.ToggleButton(icon_name="sidebar-show-symbolic")
        toggle_sidebar_btn.set_active(True)
        toggle_sidebar_btn.set_tooltip_text("Toggle Sidebar")
        toggle_sidebar_btn.bind_property(
            "active", self.split_view, "show-sidebar",
            0,  # DEFAULT
        )
        header.pack_start(toggle_sidebar_btn)

        # macOS Photos segmented pill (Years / Months / Days / All Photos)
        seg_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=2)
        seg_box.add_css_class("nova-segmented")
        self.group_buttons: Dict[str, Gtk.ToggleButton] = {}
        first_btn: Optional[Gtk.ToggleButton] = None
        for key, label in [
            ("years", "Years"),
            ("months", "Months"),
            ("days", "Days"),
            ("all", "All Photos"),
        ]:
            btn = Gtk.ToggleButton(label=label)
            if first_btn is None:
                first_btn = btn
            else:
                btn.set_group(first_btn)
            if key == "all":
                btn.set_active(True)
            btn.connect("toggled", self._on_grouping_toggled, key)
            seg_box.append(btn)
            self.group_buttons[key] = btn
        header.set_title_widget(seg_box)

        # Right toolbar controls
        self.search_entry = Gtk.SearchEntry()
        self.search_entry.set_placeholder_text("Search Photos")
        self.search_entry.set_max_width_chars(18)
        self.search_entry.connect("search-changed", self._on_search_changed)
        header.pack_end(self.search_entry)

        import_btn = Gtk.Button(icon_name="list-add-symbolic")
        import_btn.set_tooltip_text("Add Folder to Library")
        import_btn.connect("clicked", self._on_add_folder)
        header.pack_end(import_btn)

        zoom_scale = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 96, 260, 12)
        zoom_scale.set_value(self.thumb_size)
        zoom_scale.set_size_request(90, -1)
        zoom_scale.set_draw_value(False)
        zoom_scale.set_tooltip_text("Thumbnail Size")
        zoom_scale.connect("value-changed", self._on_zoom_changed)
        header.pack_end(zoom_scale)

        content_box.append(header)

        # Grid + Empty State Stack
        self.grid_stack = Gtk.Stack()
        self.grid_stack.set_vexpand(True)

        scroll = Gtk.ScrolledWindow()
        scroll.set_vexpand(True)
        self.flowbox = Gtk.FlowBox()
        self.flowbox.set_valign(Gtk.Align.START)
        self.flowbox.set_max_children_per_line(12)
        self.flowbox.set_min_children_per_line(2)
        self.flowbox.set_column_spacing(10)
        self.flowbox.set_row_spacing(10)
        self.flowbox.set_margin_top(16)
        self.flowbox.set_margin_bottom(24)
        self.flowbox.set_margin_start(16)
        self.flowbox.set_margin_end(16)
        self.flowbox.set_selection_mode(Gtk.SelectionMode.SINGLE)
        self.flowbox.connect("child-activated", self._on_tile_activated)
        scroll.set_child(self.flowbox)
        self.grid_stack.add_named(scroll, "grid")

        empty = Adw.StatusPage()
        empty.set_icon_name("multimedia-photo-viewer-symbolic")
        empty.set_title("No Photos Found")
        empty.set_description("Add a folder or capture a screenshot with Nova Capture.")
        add_btn = Gtk.Button(label="Import Folder…")
        add_btn.add_css_class("suggested-action")
        add_btn.add_css_class("pill")
        add_btn.set_halign(Gtk.Align.CENTER)
        add_btn.connect("clicked", self._on_add_folder)
        empty.set_child(add_btn)
        self.grid_stack.add_named(empty, "empty")

        content_box.append(self.grid_stack)

        # Bottom status bar
        self.status_label = Gtk.Label(label="0 Photos")
        self.status_label.add_css_class("dim-label")
        self.status_label.set_margin_top(4)
        self.status_label.set_margin_bottom(6)
        content_box.append(self.status_label)

        self.split_view.set_content(content_box)

        # --- Page 2: Lightbox Viewer ---
        self._build_lightbox()

    def _populate_sidebar(self) -> None:
        sections = [
            ("PHOTOS", [
                ("library", "Library", "image-x-generic-symbolic"),
                ("memories", "Memories", "starred-symbolic"),
                ("favorites", "Favorites", "emblem-favorite-symbolic"),
                ("trash", "Recently Deleted", "user-trash-symbolic"),
            ]),
            ("MEDIA TYPES", [
                ("videos", "Videos", "video-x-generic-symbolic"),
                ("screenshots", "Screenshots", "applets-screenshooter-symbolic"),
            ]),
        ]

        first_row = None
        for section_title, rows in sections:
            hdr = Gtk.Label(label=section_title, xalign=0)
            hdr.add_css_class("nova-sidebar-header")
            hdr_row = Gtk.ListBoxRow()
            hdr_row.set_selectable(False)
            hdr_row.set_activatable(False)
            hdr_row.set_child(hdr)
            self.sidebar_list.append(hdr_row)

            for key, title, icon in rows:
                row = Gtk.ListBoxRow()
                row._filter_key = key  # type: ignore[attr-defined]
                box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
                box.set_margin_top(6)
                box.set_margin_bottom(6)
                box.set_margin_start(8)
                box.set_margin_end(8)
                img = Gtk.Image.new_from_icon_name(icon)
                lbl = Gtk.Label(label=title, xalign=0)
                box.append(img)
                box.append(lbl)
                row.set_child(box)
                self.sidebar_list.append(row)
                if first_row is None:
                    first_row = row

        if first_row is not None:
            self.sidebar_list.select_row(first_row)

    def _build_lightbox(self) -> None:
        lb_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        lb_box.add_css_class("nova-lightbox-bg")

        lb_header = Adw.HeaderBar()
        lb_header.set_show_start_title_buttons(False)
        lb_header.set_show_end_title_buttons(False)

        back_btn = Gtk.Button(icon_name="go-previous-symbolic", label="Library")
        back_btn.connect("clicked", lambda *_: self._close_lightbox())
        lb_header.pack_start(back_btn)

        self.lb_title = Gtk.Label(label="")
        self.lb_title.add_css_class("title-4")
        lb_header.set_title_widget(self.lb_title)

        self.lb_fav_btn = Gtk.ToggleButton(icon_name="emblem-favorite-symbolic")
        self.lb_fav_btn.set_tooltip_text("Favorite (F)")
        self.lb_fav_btn.connect("toggled", self._on_lb_fav_toggled)
        lb_header.pack_end(self.lb_fav_btn)

        rot_btn = Gtk.Button(icon_name="object-rotate-right-symbolic")
        rot_btn.set_tooltip_text("Rotate Right (R)")
        rot_btn.connect("clicked", lambda *_: self._rotate_lightbox(90))
        lb_header.pack_end(rot_btn)

        self.info_btn = Gtk.MenuButton(icon_name="dialog-information-symbolic")
        self.info_btn.set_tooltip_text("Photo Info (I)")
        self.info_popover = Gtk.Popover()
        self.info_label = Gtk.Label(xalign=0, selectable=True)
        self.info_label.set_margin_top(10)
        self.info_label.set_margin_bottom(10)
        self.info_label.set_margin_start(12)
        self.info_label.set_margin_end(12)
        self.info_popover.set_child(self.info_label)
        self.info_btn.set_popover(self.info_popover)
        lb_header.pack_end(self.info_btn)

        trash_btn = Gtk.Button(icon_name="user-trash-symbolic")
        trash_btn.set_tooltip_text("Move to Recently Deleted")
        trash_btn.connect("clicked", self._on_lb_trash)
        lb_header.pack_end(trash_btn)

        lb_box.append(lb_header)

        overlay = Gtk.Overlay()
        overlay.set_vexpand(True)

        self.lb_picture = Gtk.Picture()
        self.lb_picture.set_content_fit(Gtk.ContentFit.CONTAIN)
        self.lb_picture.set_can_shrink(True)
        overlay.set_child(self.lb_picture)

        prev_btn = Gtk.Button(icon_name="go-previous-symbolic")
        prev_btn.add_css_class("circular")
        prev_btn.add_css_class("nova-glass-pill")
        prev_btn.set_halign(Gtk.Align.START)
        prev_btn.set_valign(Gtk.Align.CENTER)
        prev_btn.set_margin_start(16)
        prev_btn.connect("clicked", lambda *_: self._step_lightbox(-1))
        overlay.add_overlay(prev_btn)

        next_btn = Gtk.Button(icon_name="go-next-symbolic")
        next_btn.add_css_class("circular")
        next_btn.add_css_class("nova-glass-pill")
        next_btn.set_halign(Gtk.Align.END)
        next_btn.set_valign(Gtk.Align.CENTER)
        next_btn.set_margin_end(16)
        next_btn.connect("clicked", lambda *_: self._step_lightbox(1))
        overlay.add_overlay(next_btn)

        lb_box.append(overlay)
        self.root_stack.add_named(lb_box, "lightbox")

    def _setup_shortcuts(self) -> None:
        ctrl = Gtk.EventControllerKey()
        ctrl.connect("key-pressed", self._on_key_pressed)
        self.add_controller(ctrl)

    def _on_key_pressed(self, _ctrl, keyval: int, _keycode: int, _state: Gdk.ModifierType) -> bool:
        if self.root_stack.get_visible_child_name() != "lightbox":
            return False
        if keyval == Gdk.KEY_Escape:
            self._close_lightbox()
            return True
        if keyval == Gdk.KEY_Left:
            self._step_lightbox(-1)
            return True
        if keyval == Gdk.KEY_Right:
            self._step_lightbox(1)
            return True
        if keyval in (Gdk.KEY_r, Gdk.KEY_R):
            self._rotate_lightbox(90)
            return True
        if keyval in (Gdk.KEY_f, Gdk.KEY_F):
            self.lb_fav_btn.set_active(not self.lb_fav_btn.get_active())
            return True
        return False

    def _scan_library(self, initial_paths: Optional[List[Path]] = None) -> None:
        roots: List[Path] = []
        if initial_paths:
            for p in initial_paths:
                if p.is_file() and p.suffix.lower() in ALL_MEDIA_EXTS:
                    self.all_items.append(PhotoItem(p))
                elif p.is_dir():
                    roots.append(p)
        else:
            pics = Path.home() / "Pictures"
            if pics.is_dir():
                roots.append(pics)
            for f in self.extra_folders:
                fp = Path(f)
                if fp.is_dir() and fp not in roots:
                    roots.append(fp)

        seen = {str(i.path) for i in self.all_items}
        for root in roots:
            for dirpath, _dirnames, filenames in os.walk(root):
                for fn in filenames:
                    fp = Path(dirpath) / fn
                    if fp.suffix.lower() in ALL_MEDIA_EXTS and str(fp) not in seen:
                        seen.add(str(fp))
                        self.all_items.append(PhotoItem(fp))

        self.all_items.sort(key=lambda x: x.mtime, reverse=True)
        self._apply_filter()

        if initial_paths and len(initial_paths) == 1 and initial_paths[0].is_file() and self.filtered_items:
            self._open_lightbox(0)

    def _apply_filter(self) -> None:
        q = self.search_query.strip().lower()
        items: List[PhotoItem] = []

        for item in self.all_items:
            key = str(item.path)
            if self.current_filter == "trash":
                if key not in self.trashed:
                    continue
            else:
                if key in self.trashed:
                    continue
                if self.current_filter == "favorites" and key not in self.favorites:
                    continue
                elif self.current_filter == "videos" and not item.is_video:
                    continue
                elif self.current_filter == "screenshots" and not item.is_screenshot:
                    continue
                elif self.current_filter == "memories":
                    # Memories: group highlight — newest 24 items
                    if len(items) >= 24:
                        continue

            if q and q not in item.name.lower() and q not in item.dt.strftime("%Y-%m-%d").lower():
                continue
            items.append(item)

        self.filtered_items = items
        self._rebuild_grid()

    def _rebuild_grid(self) -> None:
        while True:
            child = self.flowbox.get_first_child()
            if child is None:
                break
            self.flowbox.remove(child)

        if not self.filtered_items:
            self.grid_stack.set_visible_child_name("empty")
            self.status_label.set_text("0 Photos")
            return

        self.grid_stack.set_visible_child_name("grid")
        self.status_label.set_text(f"{len(self.filtered_items)} Items")

        for idx, item in enumerate(self.filtered_items):
            tile = self._create_tile(idx, item)
            self.flowbox.append(tile)

    def _create_tile(self, idx: int, item: PhotoItem) -> Gtk.Widget:
        overlay = Gtk.Overlay()
        overlay.add_css_class("nova-photo-tile")
        overlay.set_overflow(Gtk.Overflow.HIDDEN)
        overlay.set_size_request(self.thumb_size, self.thumb_size)
        overlay._item_index = idx  # type: ignore[attr-defined]

        pic = Gtk.Picture()
        pic.set_content_fit(Gtk.ContentFit.COVER)
        pic.set_size_request(self.thumb_size, self.thumb_size)
        overlay.set_child(pic)

        if str(item.path) in self.favorites:
            fav = Gtk.Image.new_from_icon_name("emblem-favorite-symbolic")
            fav.add_css_class("nova-fav-badge")
            fav.set_halign(Gtk.Align.END)
            fav.set_valign(Gtk.Align.END)
            fav.set_margin_end(6)
            fav.set_margin_bottom(6)
            overlay.add_overlay(fav)

        if item.is_video:
            vid = Gtk.Image.new_from_icon_name("media-playback-start-symbolic")
            vid.add_css_class("nova-glass-pill")
            vid.set_halign(Gtk.Align.START)
            vid.set_valign(Gtk.Align.END)
            vid.set_margin_start(6)
            vid.set_margin_bottom(6)
            overlay.add_overlay(vid)

        cache_key = f"{item.path}:{self.thumb_size}"
        if cache_key in self.thumb_cache:
            pic.set_paintable(self.thumb_cache[cache_key])
        elif not item.is_video:
            self.executor.submit(self._load_thumb_async, item.path, self.thumb_size, pic, cache_key)

        return overlay

    def _load_thumb_async(self, path: Path, size: int, pic: Gtk.Picture, cache_key: str) -> None:
        try:
            pb = GdkPixbuf.Pixbuf.new_from_file_at_scale(str(path), size * 2, size * 2, True)
            if pb is None:
                return
            texture = Gdk.Texture.new_for_pixbuf(pb)

            def apply() -> bool:
                self.thumb_cache[cache_key] = texture
                pic.set_paintable(texture)
                return False

            GLib.idle_add(apply)
        except Exception:
            pass

    def _on_sidebar_selected(self, _box: Gtk.ListBox, row: Optional[Gtk.ListBoxRow]) -> None:
        if row is None:
            return
        fk = getattr(row, "_filter_key", None)
        if fk:
            self.current_filter = fk
            if hasattr(self, "flowbox"):
                self._apply_filter()

    def _on_grouping_toggled(self, btn: Gtk.ToggleButton, key: str) -> None:
        if btn.get_active():
            self.current_grouping = key
            self._apply_filter()

    def _on_search_changed(self, entry: Gtk.SearchEntry) -> None:
        self.search_query = entry.get_text()
        self._apply_filter()

    def _on_zoom_changed(self, scale: Gtk.Scale) -> None:
        self.thumb_size = int(scale.get_value())
        self._rebuild_grid()

    def _on_add_folder(self, _btn: Gtk.Button) -> None:
        dialog = Gtk.FileDialog(title="Select Photo Folder")
        dialog.select_folder(self, None, self._on_folder_chosen)

    def _on_folder_chosen(self, dialog: Gtk.FileDialog, result: Gio.AsyncResult) -> None:
        try:
            folder = dialog.select_folder_finish(result)
            if folder is not None:
                path_str = folder.get_path()
                if path_str and path_str not in self.extra_folders:
                    self.extra_folders.append(path_str)
                    self._save_state()
                    self.all_items.clear()
                    self._scan_library()
        except Exception:
            pass

    def _on_tile_activated(self, _fb: Gtk.FlowBox, child: Gtk.FlowBoxChild) -> None:
        widget = child.get_child()
        idx = getattr(widget, "_item_index", -1)
        if 0 <= idx < len(self.filtered_items):
            self._open_lightbox(idx)

    def _open_lightbox(self, idx: int) -> None:
        self.lightbox_index = idx
        self.lightbox_rotation = 0
        self._refresh_lightbox()
        self.root_stack.set_visible_child_name("lightbox")

    def _close_lightbox(self) -> None:
        self.root_stack.set_visible_child_name("library")

    def _step_lightbox(self, delta: int) -> None:
        if not self.filtered_items:
            return
        self.lightbox_index = (self.lightbox_index + delta) % len(self.filtered_items)
        self.lightbox_rotation = 0
        self._refresh_lightbox()

    def _rotate_lightbox(self, degrees: int) -> None:
        self.lightbox_rotation = (self.lightbox_rotation + degrees) % 360
        self._refresh_lightbox()

    def _refresh_lightbox(self) -> None:
        if not (0 <= self.lightbox_index < len(self.filtered_items)):
            return
        item = self.filtered_items[self.lightbox_index]
        self.lb_title.set_text(item.name)
        self.lb_fav_btn.set_active(str(item.path) in self.favorites)

        try:
            pb = GdkPixbuf.Pixbuf.new_from_file(str(item.path))
            if pb is not None:
                if self.lightbox_rotation:
                    rot_map = {
                        90: GdkPixbuf.PixbufRotation.CLOCKWISE,
                        180: GdkPixbuf.PixbufRotation.UPSIDEDOWN,
                        270: GdkPixbuf.PixbufRotation.COUNTERCLOCKWISE,
                    }
                    pb = pb.rotate_simple(rot_map.get(self.lightbox_rotation, GdkPixbuf.PixbufRotation.NONE))
                self.lb_picture.set_paintable(Gdk.Texture.new_for_pixbuf(pb))
                dims = f"{pb.get_width()} × {pb.get_height()}"
            else:
                dims = "Unknown"
        except Exception:
            dims = "Preview unavailable"

        mime, _ = mimetypes.guess_type(str(item.path))
        size_kb = item.size_bytes / 1024.0
        size_str = f"{size_kb / 1024:.2f} MB" if size_kb >= 1024 else f"{size_kb:.1f} KB"
        self.info_label.set_text(
            f"Name: {item.name}\n"
            f"Dimensions: {dims}\n"
            f"Size: {size_str}\n"
            f"Type: {mime or item.ext}\n"
            f"Modified: {item.dt.strftime('%Y-%m-%d %H:%M:%S')}\n"
            f"Path: {item.path}"
        )

    def _on_lb_fav_toggled(self, btn: Gtk.ToggleButton) -> None:
        if not (0 <= self.lightbox_index < len(self.filtered_items)):
            return
        key = str(self.filtered_items[self.lightbox_index].path)
        if btn.get_active():
            self.favorites.add(key)
        else:
            self.favorites.discard(key)
        self._save_state()
        self._rebuild_grid()

    def _on_lb_trash(self, _btn: Gtk.Button) -> None:
        if not (0 <= self.lightbox_index < len(self.filtered_items)):
            return
        key = str(self.filtered_items[self.lightbox_index].path)
        if key in self.trashed:
            self.trashed.discard(key)
        else:
            self.trashed.add(key)
        self._save_state()
        self._close_lightbox()
        self._apply_filter()


class NovaPhotosApp(Adw.Application):
    """GTK4/Adw Application for Nova Photos."""

    def __init__(self) -> None:
        super().__init__(
            application_id="org.novaos.Photos",
            flags=Gio.ApplicationFlags.HANDLES_OPEN,
        )
        self._initial_paths: List[Path] = []

    def do_startup(self) -> None:
        Adw.Application.do_startup(self)
        Adw.StyleManager.get_default().set_color_scheme(Adw.ColorScheme.PREFER_DARK)
        load_nova_css()

    def do_activate(self) -> None:
        win = self.props.active_window
        if not win:
            win = NovaPhotosWindow(self, self._initial_paths or None)
        win.present()

    def do_open(self, files: List[Gio.File], _n_files: int, _hint: str) -> None:
        self._initial_paths = [Path(f.get_path()) for f in files if f.get_path()]
        self.activate()


def main(argv: Optional[List[str]] = None) -> int:
    app = NovaPhotosApp()
    return app.run(argv if argv is not None else sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
