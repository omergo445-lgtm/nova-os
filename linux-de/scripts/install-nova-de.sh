#!/usr/bin/env bash
# 1-Line Prebuilt Installer for NOVA DE on Arch Linux (Zero Local Compilation!)
# Usage:
#   REPO="owner/repo" ./install-nova-de.sh [--with-apps]
set -euo pipefail

REPO="${REPO:-}"
if [ -z "$REPO" ]; then
    echo "Usage: REPO=<github-owner>/<github-repo> $0 [--with-apps]"
    exit 1
fi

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

echo "==> Installing precompiled nova-de package via pacman (zero local compiling)..."
sudo pacman -Sy --needed nova-de

if [[ "${1:-}" == "--with-apps" ]]; then
    echo "==> Installing Ghostty, fish, fastfetch, and Zed from official Arch [extra]..."
    sudo pacman -S --needed ghostty fish fastfetch zed

    if ! command -v helium-browser >/dev/null 2>&1 && ! command -v helium >/dev/null 2>&1; then
        if command -v yay >/dev/null 2>&1; then
            yay -S --needed helium-browser-bin
        elif command -v paru >/dev/null 2>&1; then
            paru -S --needed helium-browser-bin
        else
            echo "==> Tip: Install Helium Browser via 'yay -S helium-browser-bin' or https://helium.computer"
        fi
    fi
fi

echo ""
echo "✓ NOVA Desktop is installed! Log out and choose 'NOVA Desktop' on your Wayland login screen."
