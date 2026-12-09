#!/usr/bin/env python3
"""NOVA Welcome — macOS 27 Setup Assistant 1:1 with direct Nova App Store access."""

from __future__ import annotations

import subprocess
import sys
import threading
from pathlib import Path
from typing import Dict, List

APPS_ROOT = Path(__file__).resolve().parent.parent
if str(APPS_ROOT) not in sys.path:
    sys.path.insert(0, str(APPS_ROOT))

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gio, GLib, Gtk

from common import (
    configure_icon_theme,
    make_glass_card,
    make_macos_headerbar,
    make_segmented_control,
    set_color_scheme,
    setup_nova_window,
)

WELCOME_DONE_FLAG = Path.home() / ".config" / "nova-desktop" / "welcome-done"

ESSENTIAL_APPS = [
    ("firefox", "Firefox", "Fast & private web browser", "pacman", "firefox"),
    ("libreoffice", "LibreOffice", "Complete office suite", "pacman", "libreoffice-fresh"),
    ("vlc", "VLC Media Player", "Play all media formats", "pacman", "vlc"),
    ("gimp", "GIMP", "Image & photo editing", "pacman", "gimp"),
    ("vscode", "Visual Studio Code", "Developer code editor (AUR)", "aur", "visual-studio-code-bin"),
    ("obs", "OBS Studio", "Screen recording & streaming", "flathub", "com.obsproject.Studio"),
]


class WelcomeWindow(Adw.ApplicationWindow):
    """macOS 27 Setup Assistant wizard."""

    def __init__(self, app: Adw.Application) -> None:
        super().__init__(application=app)
        setup_nova_window(self, "Setup Assistant", width=780, height=580)

        self._step = 0
        self._steps = ["welcome", "appearance", "apps", "ready"]
        self._app_checks: Dict[str, Gtk.CheckButton] = {}
        self._install_status: Optional[Gtk.Label] = None

        self._build_ui()
        self._update_nav()

    def _build_ui(self) -> None:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        header = make_macos_headerbar(self, title="Setup Assistant")
        outer.append(header)

        content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        content.add_css_class("nova-content")
        content.set_vexpand(True)

        self._stack = Gtk.Stack()
        self._stack.set_vexpand(True)
        self._stack.set_transition_type(Gtk.StackTransitionType.SLIDE_LEFT_RIGHT)

        self._stack.add_named(self._page_welcome(), "welcome")
        self._stack.add_named(self._page_appearance(), "appearance")
        self._stack.add_named(self._page_apps(), "apps")
        self._stack.add_named(self._page_ready(), "ready")

        content.append(self._stack)

        # Bottom navigation bar
        nav = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        nav.add_css_class("nova-pathbar")
        nav.set_margin_top(6)
        nav.set_margin_bottom(6)
        nav.set_margin_start(14)
        nav.set_margin_end(14)

        self._back_btn = Gtk.Button(label="Back")
        self._back_btn.add_css_class("nova-subtle-btn")
        self._back_btn.connect("clicked", lambda *_: self._prev_step())

        self._step_lbl = Gtk.Label(label="Step 1 of 4", hexpand=True)
        self._step_lbl.add_css_class("nova-caption")

        self._next_btn = Gtk.Button(label="Continue")
        self._next_btn.add_css_class("nova-accent-btn")
        self._next_btn.add_css_class("nova-pill")
        self._next_btn.connect("clicked", lambda *_: self._next_step())

        nav.append(self._back_btn)
        nav.append(self._step_lbl)
        nav.append(self._next_btn)
        content.append(nav)

        outer.append(content)
        self.set_content(outer)

    def _page_welcome(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        box.set_valign(Gtk.Align.CENTER)
        box.set_halign(Gtk.Align.CENTER)
        box.set_margin_start(48)
        box.set_margin_end(48)

        icon = Gtk.Image.new_from_icon_name("desktop")
        icon.set_pixel_size(84)
        title = Gtk.Label(label="Welcome to NOVA Desktop")
        title.add_css_class("nova-title-large")
        sub = Gtk.Label(
            label="macOS 27 Liquid Glass experience on Arch Linux.\n"
            "Customize your appearance, pick your favorite apps from Nova App Store, and get started.",
            justify=Gtk.Justification.CENTER,
        )
        sub.add_css_class("nova-subtitle")
        sub.set_wrap(True)

        box.append(icon)
        box.append(title)
        box.append(sub)
        return box

    def _page_appearance(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        box.set_margin_top(28)
        box.set_margin_start(44)
        box.set_margin_end(44)

        box.append(Gtk.Label(label="Choose Your Look", xalign=0.0, css_classes=["nova-title-large"]))
        box.append(
            Gtk.Label(
                label="Select Light, Dark, or Auto appearance and enable Hatter Blue squircle icons.",
                xalign=0.0,
                css_classes=["nova-subtitle"],
            )
        )

        card = make_glass_card()
        card.append(Gtk.Label(label="Appearance Mode", xalign=0.0, css_classes=["nova-title-section"]))
        card.append(
            make_segmented_control(
                [("light", "Light"), ("dark", "Dark"), ("auto", "Auto")],
                active_id="auto",
                on_change=set_color_scheme,
            )
        )

        hatter_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        hatter_row.append(Gtk.Label(label="Use Hatter Blue Icon Theme", xalign=0.0, hexpand=True))
        sw = Gtk.Switch(valign=Gtk.Align.CENTER)
        sw.set_active(True)
        sw.connect("notify::active", self._on_hatter_switch)
        hatter_row.append(sw)
        card.append(hatter_row)

        box.append(card)
        return box

    def _page_apps(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        box.set_margin_top(20)
        box.set_margin_bottom(12)
        box.set_margin_start(36)
        box.set_margin_end(36)

        top = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        title_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2, hexpand=True)
        title_box.append(Gtk.Label(label="Choose Apps to Install", xalign=0.0, css_classes=["nova-title-large"]))
        title_box.append(
            Gtk.Label(
                label="Select starter apps or open Nova App Store for full Arch, AUR, Flathub & Extensions access.",
                xalign=0.0,
                css_classes=["nova-subtitle"],
            )
        )
        open_store_btn = Gtk.Button(label="Open Nova App Store")
        open_store_btn.add_css_class("nova-accent-btn")
        open_store_btn.add_css_class("nova-pill")
        open_store_btn.set_valign(Gtk.Align.CENTER)
        open_store_btn.connect("clicked", lambda *_: self._launch_app("nova-store"))
        top.append(title_box)
        top.append(open_store_btn)
        box.append(top)

        scroller = Gtk.ScrolledWindow()
        scroller.set_vexpand(True)
        list_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)

        for app_id, name, desc, source, pkg_name in ESSENTIAL_APPS:
            card = make_glass_card()
            row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
            chk = Gtk.CheckButton()
            chk.set_active(app_id in ("firefox", "vlc"))
            self._app_checks[f"{source}:{pkg_name}"] = chk

            txt = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2, hexpand=True)
            txt.append(Gtk.Label(label=name, xalign=0.0, css_classes=["nova-title-section"]))
            txt.append(Gtk.Label(label=desc, xalign=0.0, css_classes=["nova-caption"]))

            badge = Gtk.Label(label=source.upper())
            badge.add_css_class("nova-badge")
            badge.set_valign(Gtk.Align.CENTER)

            row.append(chk)
            row.append(txt)
            row.append(badge)
            card.append(row)
            list_box.append(card)

        scroller.set_child(list_box)
        box.append(scroller)

        action_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        install_btn = Gtk.Button(label="Install Selected Apps")
        install_btn.add_css_class("nova-subtle-btn")
        install_btn.connect("clicked", lambda *_: self._install_selected_apps())
        self._install_status = Gtk.Label(label="", xalign=0.0, hexpand=True)
        self._install_status.add_css_class("nova-caption")
        action_row.append(install_btn)
        action_row.append(self._install_status)
        box.append(action_row)

        return box

    def _page_ready(self) -> Gtk.Widget:
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        box.set_valign(Gtk.Align.CENTER)
        box.set_halign(Gtk.Align.CENTER)
        box.set_margin_start(48)
        box.set_margin_end(48)

        icon = Gtk.Image.new_from_icon_name("emblem-ok-symbolic")
        icon.set_pixel_size(72)
        title = Gtk.Label(label="Your Mac-Style Desktop Is Ready")
        title.add_css_class("nova-title-large")
        sub = Gtk.Label(
            label="Press Super+Space anytime for Spotlight Search, or open System Settings to browse 4K Wallpapers.",
            justify=Gtk.Justification.CENTER,
        )
        sub.add_css_class("nova-subtitle")
        sub.set_wrap(True)

        wp_btn = Gtk.Button(label="Open Wallpapers in System Settings")
        wp_btn.add_css_class("nova-subtle-btn")
        wp_btn.connect("clicked", lambda *_: self._launch_app("nova-settings", ["wallpaper"]))

        box.append(icon)
        box.append(title)
        box.append(sub)
        box.append(wp_btn)
        return box

    def _on_hatter_switch(self, sw: Gtk.Switch, _pspec: object) -> None:
        try:
            g = Gio.Settings.new("org.gnome.desktop.interface")
            g.set_string("icon-theme", "Hatter-blue" if sw.get_active() else "Adwaita")
        except Exception:
            pass
        configure_icon_theme()

    def _launch_app(self, name: str, args: List[str] = ()) -> None:
        local_main = APPS_ROOT / name / "main.py"
        if local_main.exists():
            subprocess.Popen([sys.executable, str(local_main), *args])
        else:
            subprocess.Popen([name, *args])

    def _install_selected_apps(self) -> None:
        selected = [k for k, chk in self._app_checks.items() if chk.get_active()]
        if not selected:
            if self._install_status:
                self._install_status.set_text("No apps selected.")
            return

        if self._install_status:
            self._install_status.set_text(f"Installing {len(selected)} selected apps...")

        def worker() -> None:
            pacman_pkgs = [s.split(":", 1)[1] for s in selected if s.startswith("pacman:")]
            aur_pkgs = [s.split(":", 1)[1] for s in selected if s.startswith("aur:")]
            flatpak_pkgs = [s.split(":", 1)[1] for s in selected if s.startswith("flathub:")]

            try:
                if pacman_pkgs:
                    subprocess.run(["pkexec", "pacman", "-S", "--noconfirm", *pacman_pkgs], check=False)
                if aur_pkgs:
                    subprocess.run(["yay", "-S", "--noconfirm", *aur_pkgs], check=False)
                for fp in flatpak_pkgs:
                    subprocess.run(["flatpak", "install", "-y", "flathub", fp], check=False)
                GLib.idle_add(self._install_status.set_text, "Finished installing selected apps.")
            except Exception as exc:
                GLib.idle_add(self._install_status.set_text, f"Install error: {exc}")

        threading.Thread(target=worker, daemon=True).start()

    def _prev_step(self) -> None:
        if self._step > 0:
            self._step -= 1
            self._update_nav()

    def _next_step(self) -> None:
        if self._step < len(self._steps) - 1:
            self._step += 1
            self._update_nav()
        else:
            WELCOME_DONE_FLAG.parent.mkdir(parents=True, exist_ok=True)
            WELCOME_DONE_FLAG.write_text("done\n", encoding="utf-8")
            self.close()

    def _update_nav(self) -> None:
        self._stack.set_visible_child_name(self._steps[self._step])
        self._back_btn.set_sensitive(self._step > 0)
        self._step_lbl.set_text(f"Step {self._step + 1} of {len(self._steps)}")
        self._next_btn.set_label("Get Started" if self._step == len(self._steps) - 1 else "Continue")


class NovaWelcomeApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(application_id="org.nova.Welcome")

    def do_activate(self) -> None:
        win = WelcomeWindow(self)
        win.present()


def main() -> int:
    app = NovaWelcomeApp()
    return app.run(sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
