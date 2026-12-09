#!/usr/bin/env python3
"""Nova Player — macOS 27 Liquid Glass Music & Media Player with MPRIS2 (GTK4 + Libadwaita)."""

from __future__ import annotations

import os
import random
import sys
from pathlib import Path
from typing import Dict, List, Optional

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
gi.require_version("Gst", "1.0")
from gi.repository import Adw, Gdk, Gio, GLib, Gst, Gtk  # noqa: E402

from mpris import MprisService  # noqa: E402

AUDIO_EXTS = {".mp3", ".flac", ".ogg", ".opus", ".m4a", ".aac", ".wav", ".alac"}
VIDEO_EXTS = {".mp4", ".mkv", ".webm", ".mov", ".m4v"}
MEDIA_EXTS = AUDIO_EXTS | VIDEO_EXTS

FALLBACK_CSS = """
window, .background {
    background-color: rgba(26, 26, 30, 0.94);
    color: rgba(255, 255, 255, 0.94);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, sans-serif;
}
.nova-sidebar {
    background-color: rgba(38, 38, 42, 0.65);
    border-right: 1px solid rgba(255, 255, 255, 0.10);
}
.nova-traffic-dot {
    min-width: 12px;
    min-height: 12px;
    border-radius: 999px;
    padding: 0;
    border: 0.5px solid rgba(0, 0, 0, 0.25);
}
.nova-dot-close { background-color: #FF5F57; }
.nova-dot-min { background-color: #FEBC2E; }
.nova-dot-max { background-color: #28C840; }
.nova-now-playing-bar {
    background-color: rgba(44, 44, 48, 0.82);
    border-top: 0.5px solid rgba(255, 255, 255, 0.14);
    padding: 10px 18px;
}
.nova-art-box {
    background-color: rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    border: 0.5px solid rgba(255, 255, 255, 0.14);
}
.nova-play-btn {
    background-color: #FA243C;
    color: #ffffff;
    border-radius: 999px;
    min-width: 36px;
    min-height: 36px;
}
.nova-sidebar-header {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: rgba(235, 235, 245, 0.50);
    margin: 12px 12px 4px 12px;
}
.nova-mono {
    font-variant-numeric: tabular-nums;
    font-size: 11px;
    color: rgba(235, 235, 245, 0.65);
}
"""


def load_nova_css() -> None:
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
    box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
    box.add_css_class("nova-traffic-lights")
    box.set_valign(Gtk.Align.CENTER)
    for cls, tip, cb in [
        ("nova-dot-close", "Close", lambda *_: window.close()),
        ("nova-dot-min", "Minimize", lambda *_: window.minimize()),
        ("nova-dot-max", "Zoom", lambda *_: window.unmaximize() if window.is_maximized() else window.maximize()),
    ]:
        btn = Gtk.Button()
        btn.add_css_class("nova-traffic-dot")
        btn.add_css_class(cls)
        btn.set_tooltip_text(tip)
        btn.connect("clicked", cb)
        box.append(btn)
    return box


def fmt_time(ns: int) -> str:
    secs = max(0, int(ns // Gst.SECOND))
    m, s = divmod(secs, 60)
    h, m = divmod(m, 60)
    if h:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


class Track:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.uri = path.as_uri()
        self.title = path.stem
        self.artist = path.parent.name or "Unknown Artist"
        self.album = "Library"
        self.is_video = path.suffix.lower() in VIDEO_EXTS
        if " - " in self.title:
            parts = self.title.split(" - ", 1)
            self.artist = parts[0].strip()
            self.title = parts[1].strip()


class NovaPlayerWindow(Adw.ApplicationWindow):
    """Main macOS 27 Music / Media Player window."""

    def __init__(self, app: Adw.Application, initial_paths: Optional[List[Path]] = None) -> None:
        super().__init__(application=app, title="Music")
        self.set_default_size(1120, 720)
        self.set_icon_name("multimedia-video-player")

        Gst.init(None)
        self.playbin = Gst.ElementFactory.make("playbin", "nova-playbin")
        if self.playbin is not None:
            bus = self.playbin.get_bus()
            bus.add_signal_watch()
            bus.connect("message::eos", self._on_gst_eos)
            bus.connect("message::error", self._on_gst_error)

        self.tracks: List[Track] = []
        self.filtered_tracks: List[Track] = []
        self.current_index = -1
        self.is_playing = False
        self.shuffle = False
        self.repeat_mode = "None"  # None | All | One
        self.volume = 0.85
        self.seeking_guard = False
        self.current_section = "songs"
        self.search_query = ""

        self._build_ui()
        self.mpris = MprisService(
            on_play=lambda: GLib.idle_add(self.play),
            on_pause=lambda: GLib.idle_add(self.pause),
            on_play_pause=lambda: GLib.idle_add(self.toggle_play_pause),
            on_stop=lambda: GLib.idle_add(self.stop),
            on_next=lambda: GLib.idle_add(self.next_track),
            on_previous=lambda: GLib.idle_add(self.prev_track),
            on_seek=lambda off: GLib.idle_add(self._mpris_seek, off),
            on_set_position=lambda pos: GLib.idle_add(self._mpris_set_pos, pos),
            on_set_volume=lambda v: GLib.idle_add(self.set_volume, v),
            on_raise=lambda: GLib.idle_add(self.present),
            on_quit=lambda: GLib.idle_add(self.close),
            get_state=self._get_mpris_state,
        )
        self.mpris.start()
        self.connect("close-request", self._on_close)

        self._scan_media(initial_paths)
        GLib.timeout_add(300, self._poll_position)

    def _build_ui(self) -> None:
        root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        self.set_content(root)

        self.split = Adw.OverlaySplitView()
        self.split.set_vexpand(True)
        self.split.set_min_sidebar_width(210)
        self.split.set_max_sidebar_width(260)
        root.append(self.split)

        # Sidebar
        sb_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        sb_box.add_css_class("nova-sidebar")

        sb_header = Adw.HeaderBar()
        sb_header.set_show_start_title_buttons(False)
        sb_header.set_show_end_title_buttons(False)
        sb_header.set_show_title(False)
        sb_header.pack_start(make_traffic_lights(self))
        sb_box.append(sb_header)

        self.search_entry = Gtk.SearchEntry()
        self.search_entry.add_css_class("nova-search")
        self.search_entry.set_placeholder_text("Search")
        self.search_entry.set_margin_start(10)
        self.search_entry.set_margin_end(10)
        self.search_entry.set_margin_bottom(8)
        self.search_entry.connect("search-changed", self._on_search_changed)
        sb_box.append(self.search_entry)

        self.sidebar_list = Gtk.ListBox()
        self.sidebar_list.add_css_class("navigation-sidebar")
        self.sidebar_list.connect("row-selected", self._on_sidebar_selected)

        sections = [
            ("LIBRARY", [
                ("songs", "Songs", "audio-x-generic-symbolic"),
                ("albums", "Albums", "media-optical-symbolic"),
                ("artists", "Artists", "avatar-default-symbolic"),
                ("videos", "Music Videos", "video-x-generic-symbolic"),
            ]),
        ]
        first_row = None
        for hdr_text, items in sections:
            hdr = Gtk.Label(label=hdr_text, xalign=0)
            hdr.add_css_class("nova-sidebar-header")
            hrow = Gtk.ListBoxRow()
            hrow.set_selectable(False)
            hrow.set_activatable(False)
            hrow.set_child(hdr)
            self.sidebar_list.append(hrow)

            for key, title, icon in items:
                row = Gtk.ListBoxRow()
                row._section = key  # type: ignore[attr-defined]
                rbox = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
                rbox.set_margin_top(6)
                rbox.set_margin_bottom(6)
                rbox.set_margin_start(8)
                rbox.set_margin_end(8)
                rbox.append(Gtk.Image.new_from_icon_name(icon))
                rbox.append(Gtk.Label(label=title, xalign=0))
                row.set_child(rbox)
                self.sidebar_list.append(row)
                if first_row is None:
                    first_row = row

        if first_row:
            self.sidebar_list.select_row(first_row)

        sb_scroll = Gtk.ScrolledWindow()
        sb_scroll.set_vexpand(True)
        sb_scroll.set_child(self.sidebar_list)
        sb_box.append(sb_scroll)
        self.split.set_sidebar(sb_box)

        # Content
        content_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        content_box.add_css_class("nova-content")

        header = Adw.HeaderBar()
        header.set_show_start_title_buttons(False)
        header.set_show_end_title_buttons(False)
        self.content_title = Gtk.Label(label="Songs")
        self.content_title.add_css_class("title-3")
        header.set_title_widget(self.content_title)

        open_btn = Gtk.Button(icon_name="document-open-symbolic", label="Open")
        open_btn.connect("clicked", self._on_open_files)
        header.pack_end(open_btn)
        content_box.append(header)

        self.track_stack = Gtk.Stack()
        self.track_stack.set_vexpand(True)

        scroll = Gtk.ScrolledWindow()
        scroll.set_vexpand(True)
        self.track_list = Gtk.ListBox()
        self.track_list.add_css_class("boxed-list")
        self.track_list.set_margin_top(16)
        self.track_list.set_margin_bottom(16)
        self.track_list.set_margin_start(20)
        self.track_list.set_margin_end(20)
        self.track_list.connect("row-activated", self._on_track_activated)
        scroll.set_child(self.track_list)
        self.track_stack.add_named(scroll, "list")

        empty = Adw.StatusPage()
        empty.set_icon_name("multimedia-audio-player-symbolic")
        empty.set_title("No Music or Videos Found")
        empty.set_description("Add audio/video files to ~/Music or ~/Videos, or click Open.")
        empty_btn = Gtk.Button(label="Open Audio/Video…")
        empty_btn.add_css_class("suggested-action")
        empty_btn.add_css_class("pill")
        empty_btn.set_halign(Gtk.Align.CENTER)
        empty_btn.connect("clicked", self._on_open_files)
        empty.set_child(empty_btn)
        self.track_stack.add_named(empty, "empty")

        content_box.append(self.track_stack)
        self.split.set_content(content_box)

        # Bottom Now Playing Liquid Glass Bar
        np_bar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=16)
        np_bar.add_css_class("nova-now-playing-bar")

        # Left: Artwork + Title/Artist
        left = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        left.set_size_request(240, -1)
        art = Gtk.Image.new_from_icon_name("audio-x-generic-symbolic")
        art.set_pixel_size(28)
        art_frame = Gtk.Box()
        art_frame.add_css_class("nova-art-box")
        art_frame.set_size_request(44, 44)
        art_frame.set_halign(Gtk.Align.CENTER)
        art_frame.set_valign(Gtk.Align.CENTER)
        art.set_hexpand(True)
        art_frame.append(art)
        left.append(art_frame)

        meta_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2)
        meta_box.set_valign(Gtk.Align.CENTER)
        self.np_title = Gtk.Label(label="Not Playing", xalign=0)
        self.np_title.set_ellipsize(3)  # Pango.EllipsizeMode.END
        self.np_title.add_css_class("heading")
        self.np_artist = Gtk.Label(label="Nova Player", xalign=0)
        self.np_artist.set_ellipsize(3)
        self.np_artist.add_css_class("dim-label")
        meta_box.append(self.np_title)
        meta_box.append(self.np_artist)
        left.append(meta_box)
        np_bar.append(left)

        # Center: Transport + Scrubber
        center = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        center.set_hexpand(True)

        controls = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        controls.set_halign(Gtk.Align.CENTER)

        self.shuffle_btn = Gtk.ToggleButton(icon_name="media-playlist-shuffle-symbolic")
        self.shuffle_btn.add_css_class("flat")
        self.shuffle_btn.connect("toggled", self._on_shuffle_toggled)
        controls.append(self.shuffle_btn)

        prev_btn = Gtk.Button(icon_name="media-skip-backward-symbolic")
        prev_btn.add_css_class("flat")
        prev_btn.connect("clicked", lambda *_: self.prev_track())
        controls.append(prev_btn)

        self.play_btn = Gtk.Button(icon_name="media-playback-start-symbolic")
        self.play_btn.add_css_class("nova-play-btn")
        self.play_btn.connect("clicked", lambda *_: self.toggle_play_pause())
        controls.append(self.play_btn)

        next_btn = Gtk.Button(icon_name="media-skip-forward-symbolic")
        next_btn.add_css_class("flat")
        next_btn.connect("clicked", lambda *_: self.next_track())
        controls.append(next_btn)

        self.repeat_btn = Gtk.Button(icon_name="media-playlist-repeat-symbolic")
        self.repeat_btn.add_css_class("flat")
        self.repeat_btn.set_tooltip_text("Repeat: Off")
        self.repeat_btn.connect("clicked", self._on_repeat_clicked)
        controls.append(self.repeat_btn)

        center.append(controls)

        scrub = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        self.elapsed_lbl = Gtk.Label(label="0:00")
        self.elapsed_lbl.add_css_class("nova-mono")
        self.progress = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0.0, 100.0, 1.0)
        self.progress.set_hexpand(True)
        self.progress.set_draw_value(False)
        self.progress.connect("value-changed", self._on_seek_slider)
        self.duration_lbl = Gtk.Label(label="0:00")
        self.duration_lbl.add_css_class("nova-mono")
        scrub.append(self.elapsed_lbl)
        scrub.append(self.progress)
        scrub.append(self.duration_lbl)
        center.append(scrub)
        np_bar.append(center)

        # Right: Volume
        right = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
        right.set_valign(Gtk.Align.CENTER)
        right.append(Gtk.Image.new_from_icon_name("audio-volume-high-symbolic"))
        self.vol_scale = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0.0, 1.0, 0.05)
        self.vol_scale.set_value(self.volume)
        self.vol_scale.set_size_request(100, -1)
        self.vol_scale.set_draw_value(False)
        self.vol_scale.connect("value-changed", lambda s: self.set_volume(s.get_value()))
        right.append(self.vol_scale)
        np_bar.append(right)

        root.append(np_bar)

    def _scan_media(self, initial_paths: Optional[List[Path]] = None) -> None:
        roots: List[Path] = []
        if initial_paths:
            for p in initial_paths:
                if p.is_file() and p.suffix.lower() in MEDIA_EXTS:
                    self.tracks.append(Track(p))
                elif p.is_dir():
                    roots.append(p)
        else:
            for folder in (Path.home() / "Music", Path.home() / "Videos"):
                if folder.is_dir():
                    roots.append(folder)

        seen = {str(t.path) for t in self.tracks}
        for root in roots:
            for dirpath, _dn, filenames in os.walk(root):
                for fn in sorted(filenames):
                    fp = Path(dirpath) / fn
                    if fp.suffix.lower() in MEDIA_EXTS and str(fp) not in seen:
                        seen.add(str(fp))
                        self.tracks.append(Track(fp))

        self._apply_filter()
        if initial_paths and self.filtered_tracks:
            self.play_index(0)

    def _apply_filter(self) -> None:
        q = self.search_query.strip().lower()
        out: List[Track] = []
        for t in self.tracks:
            if self.current_section == "videos" and not t.is_video:
                continue
            if q and q not in t.title.lower() and q not in t.artist.lower():
                continue
            out.append(t)
        self.filtered_tracks = out
        self._rebuild_list()

    def _rebuild_list(self) -> None:
        while True:
            c = self.track_list.get_first_child()
            if c is None:
                break
            self.track_list.remove(c)

        if not self.filtered_tracks:
            self.track_stack.set_visible_child_name("empty")
            return
        self.track_stack.set_visible_child_name("list")

        for idx, t in enumerate(self.filtered_tracks):
            row = Adw.ActionRow(title=GLib.markup_escape_text(t.title), subtitle=GLib.markup_escape_text(t.artist))
            row._track_index = idx  # type: ignore[attr-defined]
            icon = "video-x-generic-symbolic" if t.is_video else "audio-x-generic-symbolic"
            row.add_prefix(Gtk.Image.new_from_icon_name(icon))
            row.set_activatable(True)
            self.track_list.append(row)

    def play_index(self, idx: int) -> None:
        if not (0 <= idx < len(self.filtered_tracks)):
            return
        self.current_index = idx
        t = self.filtered_tracks[idx]
        self.np_title.set_text(t.title)
        self.np_artist.set_text(t.artist)
        if self.playbin is not None:
            self.playbin.set_state(Gst.State.NULL)
            self.playbin.set_property("uri", t.uri)
            self.playbin.set_property("volume", self.volume)
            self.playbin.set_state(Gst.State.PLAYING)
        self.is_playing = True
        self.play_btn.set_icon_name("media-playback-pause-symbolic")
        self.mpris.emit_properties_changed()

    def play(self) -> None:
        if self.current_index < 0 and self.filtered_tracks:
            self.play_index(0)
            return
        if self.playbin is not None:
            self.playbin.set_state(Gst.State.PLAYING)
        self.is_playing = True
        self.play_btn.set_icon_name("media-playback-pause-symbolic")
        self.mpris.emit_properties_changed()

    def pause(self) -> None:
        if self.playbin is not None:
            self.playbin.set_state(Gst.State.PAUSED)
        self.is_playing = False
        self.play_btn.set_icon_name("media-playback-start-symbolic")
        self.mpris.emit_properties_changed()

    def toggle_play_pause(self) -> None:
        if self.is_playing:
            self.pause()
        else:
            self.play()

    def stop(self) -> None:
        if self.playbin is not None:
            self.playbin.set_state(Gst.State.NULL)
        self.is_playing = False
        self.play_btn.set_icon_name("media-playback-start-symbolic")
        self.mpris.emit_properties_changed()

    def next_track(self) -> None:
        if not self.filtered_tracks:
            return
        if self.shuffle:
            nxt = random.randrange(len(self.filtered_tracks))
        else:
            nxt = (self.current_index + 1) % len(self.filtered_tracks)
        self.play_index(nxt)

    def prev_track(self) -> None:
        if not self.filtered_tracks:
            return
        prv = (self.current_index - 1) % len(self.filtered_tracks)
        self.play_index(prv)

    def set_volume(self, vol: float) -> None:
        self.volume = max(0.0, min(1.0, vol))
        if self.playbin is not None:
            self.playbin.set_property("volume", self.volume)
        self.mpris.emit_properties_changed()

    def _mpris_seek(self, offset_us: int) -> None:
        if self.playbin is None:
            return
        ok, pos = self.playbin.query_position(Gst.Format.TIME)
        if ok:
            target = max(0, pos + offset_us * 1000)
            self.playbin.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH | Gst.SeekFlags.KEY_UNIT, target)

    def _mpris_set_pos(self, pos_us: int) -> None:
        if self.playbin is not None:
            self.playbin.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH | Gst.SeekFlags.KEY_UNIT, max(0, pos_us * 1000))

    def _get_mpris_state(self) -> Dict[str, object]:
        t = self.filtered_tracks[self.current_index] if 0 <= self.current_index < len(self.filtered_tracks) else None
        pos_us = 0
        dur_us = 0
        if self.playbin is not None:
            ok_p, pos = self.playbin.query_position(Gst.Format.TIME)
            ok_d, dur = self.playbin.query_duration(Gst.Format.TIME)
            if ok_p:
                pos_us = pos // 1000
            if ok_d:
                dur_us = dur // 1000
        status = "Playing" if self.is_playing else ("Paused" if t else "Stopped")
        return {
            "status": status,
            "loop": self.repeat_mode,
            "shuffle": self.shuffle,
            "volume": self.volume,
            "position_us": pos_us,
            "length_us": dur_us,
            "title": t.title if t else "Not Playing",
            "artist": t.artist if t else "Nova Player",
            "album": t.album if t else "",
        }

    def _poll_position(self) -> bool:
        if self.playbin is None or not self.is_playing:
            return True
        ok_p, pos = self.playbin.query_position(Gst.Format.TIME)
        ok_d, dur = self.playbin.query_duration(Gst.Format.TIME)
        if ok_p and ok_d and dur > 0:
            self.seeking_guard = True
            self.progress.set_range(0.0, float(dur / Gst.SECOND))
            self.progress.set_value(float(pos / Gst.SECOND))
            self.seeking_guard = False
            self.elapsed_lbl.set_text(fmt_time(pos))
            self.duration_lbl.set_text(fmt_time(dur))
        return True

    def _on_seek_slider(self, scale: Gtk.Scale) -> None:
        if self.seeking_guard or self.playbin is None:
            return
        self.playbin.seek_simple(
            Gst.Format.TIME,
            Gst.SeekFlags.FLUSH | Gst.SeekFlags.KEY_UNIT,
            int(scale.get_value() * Gst.SECOND),
        )

    def _on_gst_eos(self, _bus: Gst.Bus, _msg: Gst.Message) -> None:
        if self.repeat_mode == "One":
            self.play_index(self.current_index)
        elif self.repeat_mode == "All" or self.current_index + 1 < len(self.filtered_tracks):
            self.next_track()
        else:
            self.stop()

    def _on_gst_error(self, _bus: Gst.Bus, _msg: Gst.Message) -> None:
        self.stop()

    def _on_sidebar_selected(self, _lb: Gtk.ListBox, row: Optional[Gtk.ListBoxRow]) -> None:
        if row is None:
            return
        sec = getattr(row, "_section", None)
        if sec:
            self.current_section = sec
            if hasattr(self, "content_title"):
                self.content_title.set_text(sec.capitalize())
            if hasattr(self, "track_list"):
                self._apply_filter()

    def _on_search_changed(self, entry: Gtk.SearchEntry) -> None:
        self.search_query = entry.get_text()
        self._apply_filter()

    def _on_track_activated(self, _lb: Gtk.ListBox, row: Gtk.ListBoxRow) -> None:
        idx = getattr(row, "_track_index", -1)
        if 0 <= idx < len(self.filtered_tracks):
            self.play_index(idx)

    def _on_shuffle_toggled(self, btn: Gtk.ToggleButton) -> None:
        self.shuffle = btn.get_active()

    def _on_repeat_clicked(self, btn: Gtk.Button) -> None:
        order = ["None", "All", "One"]
        self.repeat_mode = order[(order.index(self.repeat_mode) + 1) % len(order)]
        btn.set_tooltip_text(f"Repeat: {self.repeat_mode}")

    def _on_open_files(self, _btn: Gtk.Button) -> None:
        dialog = Gtk.FileDialog(title="Open Media Files")
        dialog.open_multiple(self, None, self._on_files_chosen)

    def _on_files_chosen(self, dialog: Gtk.FileDialog, res: Gio.AsyncResult) -> None:
        try:
            files = dialog.open_multiple_finish(res)
            start_idx = len(self.tracks)
            for i in range(files.get_n_items()):
                f = files.get_item(i)
                if f and f.get_path():
                    self.tracks.append(Track(Path(f.get_path())))
            self._apply_filter()
            if len(self.filtered_tracks) > start_idx:
                self.play_index(start_idx)
        except Exception:
            pass

    def _on_close(self, _win: Gtk.Window) -> bool:
        self.stop()
        self.mpris.stop()
        return False


class NovaPlayerApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(
            application_id="org.novaos.Player",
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
            win = NovaPlayerWindow(self, self._initial_paths or None)
        win.present()

    def do_open(self, files: List[Gio.File], _n_files: int, _hint: str) -> None:
        self._initial_paths = [Path(f.get_path()) for f in files if f.get_path()]
        self.activate()


def main(argv: Optional[List[str]] = None) -> int:
    app = NovaPlayerApp()
    return app.run(argv if argv is not None else sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
