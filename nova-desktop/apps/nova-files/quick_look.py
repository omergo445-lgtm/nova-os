"""Quick Look floating Liquid Glass preview window with SHA-256 verification."""

from __future__ import annotations

import threading
from pathlib import Path

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gio, GLib, Gtk

from common import make_macos_headerbar, setup_nova_window
from file_engine import FileItem, compute_sha256


class QuickLookWindow(Adw.Window):
    """macOS Quick Look HUD for inspecting files, images, text, and SHA-256."""

    def __init__(self, parent: Gtk.Window, item: FileItem) -> None:
        super().__init__(transient_for=parent, modal=False)
        setup_nova_window(self, f"Quick Look — {item.name}", width=660, height=520)

        root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)

        open_btn = Gtk.Button(label="Open")
        open_btn.add_css_class("nova-accent-btn")
        open_btn.connect("clicked", lambda *_: self._open_default(item.path))

        header = make_macos_headerbar(self, title=item.name, end_widgets=[open_btn])
        root.append(header)

        content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        content.add_css_class("nova-content")
        content.set_vexpand(True)
        content.set_margin_top(16)
        content.set_margin_bottom(16)
        content.set_margin_start(18)
        content.set_margin_end(18)

        preview_box = self._build_preview(item)
        preview_box.set_vexpand(True)
        content.append(preview_box)

        # Metadata + SHA-256 card
        meta_card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        meta_card.add_css_class("nova-glass-card")

        row1 = Gtk.Label(
            label=f"Kind: {item.mime_type}   •   Size: {item.size_str}   •   Modified: {item.modified_str}",
            xalign=0.0,
        )
        row1.add_css_class("nova-subtitle")
        meta_card.append(row1)

        sha_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        sha_title = Gtk.Label(label="SHA-256:", xalign=0.0)
        sha_title.add_css_class("nova-caption")
        self._sha_label = Gtk.Label(label="Calculating...", xalign=0.0)
        self._sha_label.add_css_class("nova-mono")
        self._sha_label.set_selectable(True)
        self._sha_label.set_ellipsize(3)
        self._sha_label.set_hexpand(True)
        sha_box.append(sha_title)
        sha_box.append(self._sha_label)
        meta_card.append(sha_box)

        content.append(meta_card)
        root.append(content)
        self.set_content(root)

        self._start_sha256(item.path)

    def _build_preview(self, item: FileItem) -> Gtk.Widget:
        if item.mime_type.startswith("image/") and item.path.is_file():
            pic = Gtk.Picture.new_for_filename(str(item.path))
            pic.set_can_shrink(True)
            pic.set_content_fit(Gtk.ContentFit.CONTAIN)
            return pic

        if (
            item.mime_type.startswith("text/")
            or item.path.suffix.lower() in (".py", ".js", ".ts", ".json", ".md", ".sh", ".css", ".yml", ".yaml", ".toml")
        ) and item.path.is_file():
            try:
                text = item.path.read_text(encoding="utf-8", errors="replace")[:32768]
                tv = Gtk.TextView()
                tv.set_editable(False)
                tv.set_monospace(True)
                tv.get_buffer().set_text(text)
                scroller = Gtk.ScrolledWindow()
                scroller.set_child(tv)
                scroller.add_css_class("nova-glass-card")
                return scroller
            except Exception:
                pass

        center = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        center.set_valign(Gtk.Align.CENTER)
        center.set_halign(Gtk.Align.CENTER)
        img = Gtk.Image.new_from_icon_name(item.icon_name)
        img.set_pixel_size(96)
        lbl = Gtk.Label(label=item.name)
        lbl.add_css_class("nova-title-section")
        center.append(img)
        center.append(lbl)
        return center

    def _start_sha256(self, path: Path) -> None:
        def worker() -> None:
            digest = compute_sha256(path)
            GLib.idle_add(self._sha_label.set_text, digest)

        threading.Thread(target=worker, daemon=True).start()

    def _open_default(self, path: Path) -> None:
        try:
            Gio.AppInfo.launch_default_for_uri(path.as_uri(), None)
        except Exception:
            pass
