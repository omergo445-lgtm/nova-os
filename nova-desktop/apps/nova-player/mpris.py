"""MPRIS2 D-Bus interface (org.mpris.MediaPlayer2.novaplayer) via Gio.DBus."""

from __future__ import annotations

from typing import Callable, Dict, Optional

from gi.repository import Gio, GLib

MPRIS_XML = """
<node>
  <interface name="org.mpris.MediaPlayer2">
    <method name="Raise"/>
    <method name="Quit"/>
    <property name="CanQuit" type="b" access="read"/>
    <property name="CanRaise" type="b" access="read"/>
    <property name="HasTrackList" type="b" access="read"/>
    <property name="Identity" type="s" access="read"/>
    <property name="DesktopEntry" type="s" access="read"/>
    <property name="SupportedUriSchemes" type="as" access="read"/>
    <property name="SupportedMimeTypes" type="as" access="read"/>
  </interface>
  <interface name="org.mpris.MediaPlayer2.Player">
    <method name="Next"/>
    <method name="Previous"/>
    <method name="Pause"/>
    <method name="PlayPause"/>
    <method name="Stop"/>
    <method name="Play"/>
    <method name="Seek">
      <arg direction="in" name="Offset" type="x"/>
    </method>
    <method name="SetPosition">
      <arg direction="in" name="TrackId" type="o"/>
      <arg direction="in" name="Position" type="x"/>
    </method>
    <method name="OpenUri">
      <arg direction="in" name="Uri" type="s"/>
    </method>
    <signal name="Seeked">
      <arg name="Position" type="x"/>
    </signal>
    <property name="PlaybackStatus" type="s" access="read"/>
    <property name="LoopStatus" type="s" access="readwrite"/>
    <property name="Rate" type="d" access="readwrite"/>
    <property name="Shuffle" type="b" access="readwrite"/>
    <property name="Metadata" type="a{sv}" access="read"/>
    <property name="Volume" type="d" access="readwrite"/>
    <property name="Position" type="x" access="read"/>
    <property name="MinimumRate" type="d" access="read"/>
    <property name="MaximumRate" type="d" access="read"/>
    <property name="CanGoNext" type="b" access="read"/>
    <property name="CanGoPrevious" type="b" access="read"/>
    <property name="CanPlay" type="b" access="read"/>
    <property name="CanPause" type="b" access="read"/>
    <property name="CanSeek" type="b" access="read"/>
    <property name="CanControl" type="b" access="read"/>
  </interface>
</node>
"""

OBJECT_PATH = "/org/mpris/MediaPlayer2"
BUS_NAME = "org.mpris.MediaPlayer2.novaplayer"


class MprisService:
    """Publishes Nova Player state and controls on the session D-Bus."""

    def __init__(
        self,
        on_play: Callable[[], None],
        on_pause: Callable[[], None],
        on_play_pause: Callable[[], None],
        on_stop: Callable[[], None],
        on_next: Callable[[], None],
        on_previous: Callable[[], None],
        on_seek: Callable[[int], None],
        on_set_position: Callable[[int], None],
        on_set_volume: Callable[[float], None],
        on_raise: Callable[[], None],
        on_quit: Callable[[], None],
        get_state: Callable[[], Dict[str, object]],
    ) -> None:
        self._callbacks = {
            "Play": on_play,
            "Pause": on_pause,
            "PlayPause": on_play_pause,
            "Stop": on_stop,
            "Next": on_next,
            "Previous": on_previous,
            "Raise": on_raise,
            "Quit": on_quit,
        }
        self._on_seek = on_seek
        self._on_set_position = on_set_position
        self._on_set_volume = on_set_volume
        self._get_state = get_state
        self._connection: Optional[Gio.DBusConnection] = None
        self._reg_ids: list[int] = []
        self._owner_id: int = 0
        self._node_info = Gio.DBusNodeInfo.new_for_xml(MPRIS_XML)

    def start(self) -> None:
        try:
            self._owner_id = Gio.bus_own_name(
                Gio.BusType.SESSION,
                BUS_NAME,
                Gio.BusNameOwnerFlags.NONE,
                self._on_bus_acquired,
                None,
                None,
            )
        except Exception:
            pass

    def stop(self) -> None:
        if self._connection is not None:
            for rid in self._reg_ids:
                self._connection.unregister_object(rid)
            self._reg_ids.clear()
        if self._owner_id:
            Gio.bus_unown_name(self._owner_id)
            self._owner_id = 0

    def _on_bus_acquired(self, conn: Gio.DBusConnection, _name: str) -> None:
        self._connection = conn
        for iface in self._node_info.interfaces:
            rid = conn.register_object(
                OBJECT_PATH,
                iface,
                self._on_method_call,
                self._on_get_property,
                self._on_set_property,
            )
            self._reg_ids.append(rid)

    def _on_method_call(
        self,
        _conn: Gio.DBusConnection,
        _sender: str,
        _path: str,
        _iface: str,
        method: str,
        params: GLib.Variant,
        invocation: Gio.DBusMethodInvocation,
    ) -> None:
        if method in self._callbacks:
            self._callbacks[method]()
        elif method == "Seek":
            offset_us = params.unpack()[0]
            self._on_seek(int(offset_us))
        elif method == "SetPosition":
            _track_id, pos_us = params.unpack()
            self._on_set_position(int(pos_us))
        invocation.return_value(None)

    def _build_metadata_variant(self, state: Dict[str, object]) -> GLib.Variant:
        meta = {
            "mpris:trackid": GLib.Variant("o", "/org/novaos/Player/Track/0"),
            "xesam:title": GLib.Variant("s", str(state.get("title", "Not Playing"))),
            "xesam:artist": GLib.Variant("as", [str(state.get("artist", "Nova Player"))]),
            "xesam:album": GLib.Variant("s", str(state.get("album", ""))),
            "mpris:length": GLib.Variant("x", int(state.get("length_us", 0))),
        }
        return GLib.Variant("a{sv}", meta)

    def _on_get_property(
        self,
        _conn: Gio.DBusConnection,
        _sender: str,
        _path: str,
        iface: str,
        prop: str,
    ) -> Optional[GLib.Variant]:
        if iface == "org.mpris.MediaPlayer2":
            mapping = {
                "CanQuit": GLib.Variant("b", True),
                "CanRaise": GLib.Variant("b", True),
                "HasTrackList": GLib.Variant("b", False),
                "Identity": GLib.Variant("s", "Nova Player"),
                "DesktopEntry": GLib.Variant("s", "nova-player"),
                "SupportedUriSchemes": GLib.Variant("as", ["file"]),
                "SupportedMimeTypes": GLib.Variant(
                    "as",
                    ["audio/mpeg", "audio/flac", "audio/ogg", "audio/mp4", "video/mp4", "video/webm"],
                ),
            }
            return mapping.get(prop)

        state = self._get_state()
        if prop == "PlaybackStatus":
            return GLib.Variant("s", str(state.get("status", "Stopped")))
        if prop == "LoopStatus":
            return GLib.Variant("s", str(state.get("loop", "None")))
        if prop == "Rate":
            return GLib.Variant("d", 1.0)
        if prop == "MinimumRate":
            return GLib.Variant("d", 1.0)
        if prop == "MaximumRate":
            return GLib.Variant("d", 1.0)
        if prop == "Shuffle":
            return GLib.Variant("b", bool(state.get("shuffle", False)))
        if prop == "Metadata":
            return self._build_metadata_variant(state)
        if prop == "Volume":
            return GLib.Variant("d", float(state.get("volume", 1.0)))
        if prop == "Position":
            return GLib.Variant("x", int(state.get("position_us", 0)))
        if prop in ("CanGoNext", "CanGoPrevious", "CanPlay", "CanPause", "CanSeek", "CanControl"):
            return GLib.Variant("b", True)
        return None

    def _on_set_property(
        self,
        _conn: Gio.DBusConnection,
        _sender: str,
        _path: str,
        _iface: str,
        prop: str,
        value: GLib.Variant,
    ) -> bool:
        if prop == "Volume":
            self._on_set_volume(float(value.unpack()))
            return True
        return False

    def emit_properties_changed(self) -> None:
        if self._connection is None:
            return
        state = self._get_state()
        changed = GLib.Variant(
            "a{sv}",
            {
                "PlaybackStatus": GLib.Variant("s", str(state.get("status", "Stopped"))),
                "Metadata": self._build_metadata_variant(state),
                "Volume": GLib.Variant("d", float(state.get("volume", 1.0))),
            },
        )
        invalidated = GLib.Variant("as", [])
        try:
            self._connection.emit_signal(
                None,
                OBJECT_PATH,
                "org.freedesktop.DBus.Properties",
                "PropertiesChanged",
                GLib.Variant.new_tuple(
                    GLib.Variant("s", "org.mpris.MediaPlayer2.Player"),
                    changed,
                    invalidated,
                ),
            )
        except Exception:
            pass
