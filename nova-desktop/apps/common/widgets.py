"""Reusable macOS 27 Liquid Glass GTK4 / Libadwaita widgets."""

from __future__ import annotations

from typing import Callable, Iterable, Optional, Tuple

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gtk

from .theme import apply_liquid_glass_css


class TrafficLights(Gtk.Box):
    """Authentic macOS 12px red/yellow/green traffic light window controls."""

    def __init__(
        self,
        window: Gtk.Window,
        on_close: Optional[Callable[[], None]] = None,
        on_minimize: Optional[Callable[[], None]] = None,
        on_maximize: Optional[Callable[[], None]] = None,
    ) -> None:
        super().__init__(orientation=Gtk.Orientation.HORIZONTAL, spacing=2)
        self.add_css_class("nova-traffic-lights")
        self.set_valign(Gtk.Align.CENTER)

        self._window = window

        btn_close = Gtk.Button(label="×")
        btn_close.add_css_class("traffic-light")
        btn_close.add_css_class("traffic-close")
        btn_close.set_tooltip_text("Close")
        btn_close.connect("clicked", lambda *_: on_close() if on_close else window.close())

        btn_min = Gtk.Button(label="−")
        btn_min.add_css_class("traffic-light")
        btn_min.add_css_class("traffic-min")
        btn_min.set_tooltip_text("Minimize")
        btn_min.connect(
            "clicked",
            lambda *_: on_minimize() if on_minimize else window.minimize(),
        )

        btn_max = Gtk.Button(label="+")
        btn_max.add_css_class("traffic-light")
        btn_max.add_css_class("traffic-max")
        btn_max.set_tooltip_text("Zoom")
        btn_max.connect(
            "clicked",
            lambda *_: on_maximize() if on_maximize else self._toggle_maximize(),
        )

        self.append(btn_close)
        self.append(btn_min)
        self.append(btn_max)

    def _toggle_maximize(self) -> None:
        if self._window.is_maximized():
            self._window.unmaximize()
        else:
            self._window.maximize()


def setup_nova_window(
    window: Adw.ApplicationWindow,
    title: str,
    width: int = 1040,
    height: int = 680,
    tinted: bool = False,
) -> None:
    """Configure an Adw.ApplicationWindow with macOS 27 Liquid Glass styling."""
    window.set_title(title)
    window.set_default_size(width, height)
    apply_liquid_glass_css(window=window, tinted=tinted)


def make_macos_headerbar(
    window: Gtk.Window,
    title: str = "",
    start_widgets: Iterable[Gtk.Widget] = (),
    end_widgets: Iterable[Gtk.Widget] = (),
    title_widget: Optional[Gtk.Widget] = None,
) -> Adw.HeaderBar:
    """Build a translucent macOS-style HeaderBar with left traffic lights."""
    header = Adw.HeaderBar()
    header.add_css_class("nova-headerbar")
    header.set_show_start_title_buttons(False)
    header.set_show_end_title_buttons(False)

    header.pack_start(TrafficLights(window))
    for w in start_widgets:
        header.pack_start(w)

    if title_widget is not None:
        header.set_title_widget(title_widget)
    elif title:
        lbl = Gtk.Label(label=title)
        lbl.add_css_class("nova-title-section")
        header.set_title_widget(lbl)

    for w in end_widgets:
        header.pack_end(w)

    return header


def build_sidebar_row(
    icon_name: str,
    label: str,
    badge: Optional[str] = None,
) -> Gtk.ListBoxRow:
    """Create a macOS sidebar row with Hatter/symbolic icon, label, and optional badge."""
    row = Gtk.ListBoxRow()
    box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
    box.set_margin_top(2)
    box.set_margin_bottom(2)

    img = Gtk.Image.new_from_icon_name(icon_name)
    img.set_pixel_size(16)
    box.append(img)

    lbl = Gtk.Label(label=label, xalign=0.0)
    lbl.set_hexpand(True)
    lbl.set_ellipsize(3)  # Pango.EllipsizeMode.END
    box.append(lbl)

    if badge:
        b = Gtk.Label(label=badge)
        b.add_css_class("nova-badge")
        box.append(b)

    row.set_child(box)
    return row


def make_segmented_control(
    options: Iterable[Tuple[str, str]],
    active_id: str,
    on_change: Callable[[str], None],
) -> Gtk.Box:
    """Create a macOS segmented control from (id, label_or_icon) pairs."""
    box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=2)
    box.add_css_class("nova-segmented")
    group_leader: Optional[Gtk.ToggleButton] = None

    for opt_id, label in options:
        btn = Gtk.ToggleButton(label=label)
        if group_leader is not None:
            btn.set_group(group_leader)
        else:
            group_leader = btn
        if opt_id == active_id:
            btn.set_active(True)
        btn.connect("toggled", lambda b, oid=opt_id: on_change(oid) if b.get_active() else None)
        box.append(btn)

    return box


def make_glass_card(child: Optional[Gtk.Widget] = None) -> Gtk.Box:
    """Return a Liquid Glass card container."""
    card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
    card.add_css_class("nova-glass-card")
    if child is not None:
        card.append(child)
    return card
