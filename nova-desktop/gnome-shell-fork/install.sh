#!/bin/sh
# Standalone installer for NOVA Desktop GNOME Shell fork (no meson required)
set -eu

PREFIX="${PREFIX:-/usr}"
DESTDIR="${DESTDIR:-}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
SESSION_DIR="$(cd "$ROOT/../session" && pwd)"
NOVA_SHELL_DIR="${DESTDIR}${PREFIX}/share/nova-desktop/gnome-shell"

install -Dm644 "$SESSION_DIR/nova-desktop.desktop" "${DESTDIR}${PREFIX}/share/wayland-sessions/nova-desktop.desktop"
install -Dm644 "$SESSION_DIR/nova-desktop.session" "${DESTDIR}${PREFIX}/share/gnome-session/sessions/nova-desktop.session"
install -Dm755 "$SESSION_DIR/nova-desktop-session" "${DESTDIR}${PREFIX}/bin/nova-desktop-session"
install -Dm644 "$SESSION_DIR/org.nova.desktop.gschema.xml" "${DESTDIR}${PREFIX}/share/glib-2.0/schemas/org.nova.desktop.gschema.xml"

install -Dm644 "$ROOT/modes/nova.json" "${NOVA_SHELL_DIR}/modes/nova.json"
install -Dm644 "$ROOT/modes/nova.json" "${DESTDIR}${PREFIX}/share/gnome-shell/modes/nova.json"

mkdir -p "${NOVA_SHELL_DIR}/js/ui" "${NOVA_SHELL_DIR}/theme"
cp -r "$ROOT/js/ui/"* "${NOVA_SHELL_DIR}/js/ui/"
cp -r "$ROOT/data/theme/"* "${NOVA_SHELL_DIR}/theme/"

if [ -z "$DESTDIR" ] && command -v glib-compile-schemas >/dev/null 2>&1; then
    glib-compile-schemas "${PREFIX}/share/glib-2.0/schemas"
fi

echo "Installed NOVA Desktop GNOME Shell fork to ${DESTDIR}${PREFIX}"
