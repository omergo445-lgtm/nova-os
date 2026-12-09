#!/usr/bin/env python3
"""Nova Capture — macOS 27 Liquid Glass Screenshot & Screen Recording HUD (GTK4 + Libadwaita)."""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
import threading
from datetime import datetime
from pathlib import Path
from typing import List, Optional

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gdk, Gio, GLib, Gtk  # noqa: E402

FALLBACK_CSS = """
window, .background {
    background-color: rgba(34, 34, 38, 0.90);
    color: rgba(255, 255, 255, 0.94);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, sans-serif;
}
.nova-hud-bar {
    background-color: rgba(42, 42, 46, 0.86);
    border: 0.5px solid rgba(255, 255, 255, 0.20);
    border-radius: 18px;
    padding: 10px 14px;
}
.nova-mode-btn {
    border-radius: 10px;
    padding: 8px 10px;
    min-width: 54px;
    background: transparent;
    border: 0.5px solid transparent;
}
.nova-mode-btn:checked {
    background-color: rgba(255, 255, 255, 0.16);
    border-color: rgba(255, 255, 255, 0.24);
}
.nova-capture-cta {
    background-color: #0A84FF;
    color: #ffffff;
    border-radius: 999px;
    padding: 6px 18px;
    font-weight: 600;
}
.nova-record-cta {
    background-color: #FF453A;
    color: #ffffff;
    border-radius: 999px;
    padding: 6px 18px;
    font-weight: 600;
}
.nova-traffic-dot {
    min-width: 12px;
    min-height: 12px;
    border-radius: 999px;
    padding: 0;
    border: 0.5px solid rgba(0, 0, 0, 0.25);
}
.nova-dot-close { background-color: #FF5F57; }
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


class NovaCaptureWindow(Adw.ApplicationWindow):
    """Floating macOS-style Screenshot & Screen Recording HUD."""

    def __init__(self, app: Adw.Application) -> None:
        super().__init__(application=app, title="Screenshot")
        self.set_resizable(False)
        self.set_default_size(620, 120)
        self.set_icon_name("applets-screenshooter")

        self.mode = "screen"  # screen | window | region | record_screen | record_region
        self.delay_secs = 0
        self.copy_to_clipboard = False
        self.include_audio = False
        self.save_dir = Path.home() / "Pictures" / "Screenshots"
        self.recorder_proc: Optional[subprocess.Popen] = None
        self.last_output: Optional[Path] = None
        self._countdown_id: int = 0
        self._remaining = 0

        self._build_ui()

    def _build_ui(self) -> None:
        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        outer.set_margin_top(10)
        outer.set_margin_bottom(12)
        outer.set_margin_start(12)
        outer.set_margin_end(12)
        self.set_content(outer)

        # HUD Bar
        hud = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        hud.add_css_class("nova-hud-bar")

        close_btn = Gtk.Button()
        close_btn.add_css_class("nova-traffic-dot")
        close_btn.add_css_class("nova-dot-close")
        close_btn.set_valign(Gtk.Align.CENTER)
        close_btn.set_tooltip_text("Close")
        close_btn.connect("clicked", lambda *_: self.close())
        hud.append(close_btn)

        # 5 Mode Buttons
        modes = [
            ("screen", "video-display-symbolic", "Capture Entire Screen"),
            ("window", "focus-windows-symbolic", "Capture Selected Window"),
            ("region", "selection-mode-symbolic", "Capture Selected Portion"),
            ("record_screen", "media-record-symbolic", "Record Entire Screen"),
            ("record_region", "camera-video-symbolic", "Record Selected Portion"),
        ]
        first_btn: Optional[Gtk.ToggleButton] = None
        for key, icon, tip in modes:
            btn = Gtk.ToggleButton()
            btn.add_css_class("nova-mode-btn")
            btn.set_tooltip_text(tip)
            btn.set_child(Gtk.Image.new_from_icon_name(icon))
            if first_btn is None:
                first_btn = btn
                btn.set_active(True)
            else:
                btn.set_group(first_btn)
            btn.connect("toggled", self._on_mode_toggled, key)
            hud.append(btn)

        sep = Gtk.Separator(orientation=Gtk.Orientation.VERTICAL)
        hud.append(sep)

        # Options Popover
        opts_btn = Gtk.MenuButton(label="Options")
        opts_btn.add_css_class("flat")
        opts_pop = Gtk.Popover()
        opts_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        opts_box.set_margin_top(10)
        opts_box.set_margin_bottom(10)
        opts_box.set_margin_start(12)
        opts_box.set_margin_end(12)

        timer_lbl = Gtk.Label(label="Timer", xalign=0)
        timer_lbl.add_css_class("heading")
        opts_box.append(timer_lbl)

        timer_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
        t_first: Optional[Gtk.ToggleButton] = None
        for secs, lbl in [(0, "None"), (5, "5s"), (10, "10s")]:
            tb = Gtk.ToggleButton(label=lbl)
            if t_first is None:
                t_first = tb
                tb.set_active(True)
            else:
                tb.set_group(t_first)
            tb.connect("toggled", self._on_timer_toggled, secs)
            timer_box.append(tb)
        opts_box.append(timer_box)

        clip_chk = Gtk.CheckButton(label="Copy to Clipboard")
        clip_chk.connect("toggled", lambda b: setattr(self, "copy_to_clipboard", b.get_active()))
        opts_box.append(clip_chk)

        audio_chk = Gtk.CheckButton(label="Record Microphone Audio")
        audio_chk.connect("toggled", lambda b: setattr(self, "include_audio", b.get_active()))
        opts_box.append(audio_chk)

        opts_pop.set_child(opts_box)
        opts_btn.set_popover(opts_pop)
        hud.append(opts_btn)

        # Primary Action Button
        self.cta_btn = Gtk.Button(label="Capture")
        self.cta_btn.add_css_class("nova-capture-cta")
        self.cta_btn.connect("clicked", self._on_cta_clicked)
        hud.append(self.cta_btn)

        outer.append(hud)

        # Result / Status Strip
        self.result_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self.result_box.set_visible(False)
        self.result_lbl = Gtk.Label(xalign=0)
        self.result_lbl.set_hexpand(True)
        self.result_lbl.set_ellipsize(3)
        self.result_box.append(self.result_lbl)

        open_photos_btn = Gtk.Button(label="Open in Photos")
        open_photos_btn.add_css_class("pill")
        open_photos_btn.connect("clicked", self._on_open_in_photos)
        self.result_box.append(open_photos_btn)
        outer.append(self.result_box)

    def _on_mode_toggled(self, btn: Gtk.ToggleButton, key: str) -> None:
        if not btn.get_active():
            return
        self.mode = key
        if self.recorder_proc is not None:
            return
        if key.startswith("record"):
            self.cta_btn.set_label("Record")
            self.cta_btn.remove_css_class("nova-capture-cta")
            self.cta_btn.add_css_class("nova-record-cta")
        else:
            self.cta_btn.set_label("Capture")
            self.cta_btn.remove_css_class("nova-record-cta")
            self.cta_btn.add_css_class("nova-capture-cta")

    def _on_timer_toggled(self, btn: Gtk.ToggleButton, secs: int) -> None:
        if btn.get_active():
            self.delay_secs = secs

    def _on_cta_clicked(self, _btn: Gtk.Button) -> None:
        if self.recorder_proc is not None:
            self._stop_recording()
            return
        if self.delay_secs > 0:
            self._remaining = self.delay_secs
            self.cta_btn.set_sensitive(False)
            self.cta_btn.set_label(f"{self._remaining}s…")
            self._countdown_id = GLib.timeout_add(1000, self._tick_countdown)
        else:
            self._execute_capture()

    def _tick_countdown(self) -> bool:
        self._remaining -= 1
        if self._remaining > 0:
            self.cta_btn.set_label(f"{self._remaining}s…")
            return True
        self.cta_btn.set_sensitive(True)
        self._execute_capture()
        return False

    def _next_output_path(self, is_video: bool) -> Path:
        self.save_dir.mkdir(parents=True, exist_ok=True)
        ts = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        ext = "mp4" if is_video else "png"
        return self.save_dir / f"NovaCapture_{ts}.{ext}"

    def _execute_capture(self) -> None:
        if self.mode.startswith("record"):
            self._start_recording()
            return

        out_path = self._next_output_path(is_video=False)
        self.set_visible(False)

        def worker() -> None:
            ok, msg = self._run_screenshot_backend(out_path)
            GLib.idle_add(self._on_screenshot_done, ok, out_path, msg)

        GLib.timeout_add(180, lambda: (threading.Thread(target=worker, daemon=True).start(), False)[1])

    def _run_screenshot_backend(self, out_path: Path) -> tuple[bool, str]:
        has_grim = shutil.which("grim") is not None
        has_slurp = shutil.which("slurp") is not None

        if has_grim:
            try:
                cmd: List[str] = ["grim"]
                if self.mode in ("region", "window") and has_slurp:
                    geom = subprocess.check_output(["slurp"], text=True).strip()
                    if not geom:
                        return False, "Selection cancelled"
                    cmd.extend(["-g", geom])
                cmd.append(str(out_path))
                subprocess.run(cmd, check=True, capture_output=True)
                if self.copy_to_clipboard and shutil.which("wl-copy"):
                    subprocess.run(["wl-copy", "--type", "image/png"], stdin=out_path.open("rb"), check=False)
                return True, str(out_path)
            except subprocess.CalledProcessError:
                # Fall through to XDG Desktop Portal (GNOME Shell Wayland)
                pass

        # XDG Desktop Portal Screenshot fallback (GNOME Shell Wayland)
        try:
            conn = Gio.bus_get_sync(Gio.BusType.SESSION, None)
            opts = GLib.Variant(
                "a{sv}",
                {
                    "interactive": GLib.Variant("b", self.mode != "screen"),
                    "modal": GLib.Variant("b", True),
                },
            )
            res = conn.call_sync(
                "org.freedesktop.portal.Desktop",
                "/org/freedesktop/portal/desktop",
                "org.freedesktop.portal.Screenshot",
                "Screenshot",
                GLib.Variant.new_tuple(GLib.Variant("s", ""), opts),
                GLib.VariantType("(o)"),
                Gio.DBusCallFlags.NONE,
                15000,
                None,
            )
            if res:
                return True, f"Portal capture requested ({res.unpack()[0]})"
        except Exception as exc:
            return False, f"Capture failed: {exc}"

        return False, "No screenshot backend available (install grim/slurp or xdg-desktop-portal-gnome)"

    def _on_screenshot_done(self, ok: bool, out_path: Path, msg: str) -> None:
        self.set_visible(True)
        self.cta_btn.set_label("Capture")
        self.result_box.set_visible(True)
        if ok and out_path.is_file():
            self.last_output = out_path
            self.result_lbl.set_text(f"Saved: {out_path.name}")
        else:
            self.result_lbl.set_text(msg)

    def _start_recording(self) -> None:
        wf = shutil.which("wf-recorder")
        if not wf:
            self.result_box.set_visible(True)
            self.result_lbl.set_text("wf-recorder not found for Wayland screen recording.")
            return

        out_path = self._next_output_path(is_video=True)
        cmd = [wf, "-f", str(out_path)]
        if self.mode == "record_region" and shutil.which("slurp"):
            try:
                geom = subprocess.check_output(["slurp"], text=True).strip()
                if geom:
                    cmd.extend(["-g", geom])
            except subprocess.CalledProcessError:
                return
        if self.include_audio:
            cmd.append("--audio")

        self.last_output = out_path
        self.recorder_proc = subprocess.Popen(cmd)
        self.cta_btn.set_label("Stop Recording")
        self.cta_btn.remove_css_class("nova-capture-cta")
        self.cta_btn.add_css_class("nova-record-cta")
        self.result_box.set_visible(True)
        self.result_lbl.set_text(f"Recording → {out_path.name}")

    def _stop_recording(self) -> None:
        if self.recorder_proc is not None:
            self.recorder_proc.send_signal(signal.SIGINT)
            try:
                self.recorder_proc.wait(timeout=4)
            except subprocess.TimeoutExpired:
                self.recorder_proc.kill()
            self.recorder_proc = None
        self.cta_btn.set_label("Record")
        if self.last_output:
            self.result_lbl.set_text(f"Saved recording: {self.last_output.name}")

    def _on_open_in_photos(self, _btn: Gtk.Button) -> None:
        if self.last_output and self.last_output.is_file():
            photos_bin = shutil.which("nova-photos") or str(
                Path(__file__).resolve().parent.parent / "nova-photos" / "nova-photos"
            )
            subprocess.Popen([photos_bin, str(self.last_output)])


class NovaCaptureApp(Adw.Application):
    def __init__(self) -> None:
        super().__init__(application_id="org.novaos.Capture")

    def do_startup(self) -> None:
        Adw.Application.do_startup(self)
        Adw.StyleManager.get_default().set_color_scheme(Adw.ColorScheme.PREFER_DARK)
        load_nova_css()

    def do_activate(self) -> None:
        win = self.props.active_window
        if not win:
            win = NovaCaptureWindow(self)
        win.present()


def main(argv: Optional[List[str]] = None) -> int:
    app = NovaCaptureApp()
    return app.run(argv if argv is not None else sys.argv)


if __name__ == "__main__":
    raise SystemExit(main())
