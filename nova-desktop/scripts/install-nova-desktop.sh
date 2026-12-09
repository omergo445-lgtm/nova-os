#!/usr/bin/env bash
# 1-Line Prebuilt Installer for NOVA Desktop (GNOME Shell Fork + GTK4/Libadwaita Apps) on Arch Linux
# Usage:
#   REPO="owner/repo" ./install-nova-desktop.sh [--with-apps]
set -euo pipefail

REPO="${REPO:-omergo445-lgtm/nova-os}"
WITH_APPS=false

for arg in "$@"; do
    case "$arg" in
        --with-apps)
            WITH_APPS=true
            ;;
        -h|--help)
            echo "Usage: [REPO=<github-owner>/<github-repo>] $0 [--with-apps]"
            exit 0
            ;;
        *)
            echo "Unknown option: $arg" >&2
            echo "Usage: [REPO=<github-owner>/<github-repo>] $0 [--with-apps]" >&2
            exit 1
            ;;
    esac
done

SERVER_URL="https://github.com/${REPO}/releases/download/latest-repo"

echo "==> Configuring [nova-os] binary repository from ${SERVER_URL}"
if ! grep -q '^\[nova-os\]' /etc/pacman.conf; then
    sudo tee -a /etc/pacman.conf >/dev/null <<EOF

[nova-os]
SigLevel = Optional TrustAll
Server = ${SERVER_URL}
EOF
else
    sudo sed -i "\|^\[nova-os\]|,\|^Server =| s|^Server =.*|Server = ${SERVER_URL}|" /etc/pacman.conf
fi

echo "==> Installing precompiled nova-desktop package via pacman (zero local compiling)..."
sudo pacman -Sy --needed nova-desktop

if [[ "$WITH_APPS" == "true" ]]; then
    echo "==> Installing recommended companion apps (ghostty, fish, fastfetch, zed, flatpak)..."
    sudo pacman -S --needed ghostty fish fastfetch zed flatpak

    if command -v flatpak >/dev/null 2>&1; then
        flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || true
    fi
fi

echo ""
echo "✓ NOVA Desktop is installed! Log out and choose 'NOVA Desktop' on your Wayland login screen."
