# NOVA OS — Native Zero-GTK Arch Linux Desktop Environment & Web OS Reference

**NOVA OS** pairs a next-generation **Liquid Glass × GNOME Minimalism** design language with a fast, feather-light (`~75–90 MB` shell RAM), **100% Zero-GTK** native Wayland Desktop Environment (`linux-de/`) compiled in **C++20 + QtQuick 6 + Wayland (`layer-shell-qt` + `labwc`)**, built automatically in the cloud via **GitHub Actions** into precompiled Arch Linux `.pkg.tar.zst` packages.

## Repository Structure

- **`linux-de/`** — Standalone Zero-GTK Native Linux Desktop Environment:
  - `libs/novacore/` — Shared `Nova.Core` C++20/QML library (Adaptive Liquid Glass + Lite-GPU speed mode, `/proc` & PipeWire/NM/BlueZ/UPower `SystemBridge`, `.desktop` app model, Spotlight `MathEval` & async `FileSearch`, MPRIS2 client, `LayerSurface`, and crash-isolated `ExtensionManager` + `ExtensionSlot`).
  - `shell/` & `session/` — `nova-shell` (28px Top Panel with GNOME Dynamic Workspace Pill & MPRIS Dynamic Pill, magnifying Liquid Glass Dock, Bento Control Center, Spotlight, Notification D-Bus server, PAM Lock Screen) + `/usr/share/wayland-sessions/nova-de.desktop` (`nova-session` + `labwc`).
  - `apps/nova-files/` — Custom Flagship File Explorer (Folder Tabs, Breadcrumbs/`Ctrl+L` Omnibar, Windows 11-style Home Drives capacity bars, Grid/List/3-Pane Miller Columns, `F3` Dual-Pane, `F4` Synced Terminal Drawer, Staging Drop Shelf, Spacebar Quick Look, `Ctrl+Z`/`Ctrl+Y` Undo/Redo, `Ctrl+V` direct clipboard image/text paste, Batch Rename, Archives, SHA-256 inspector).
  - `apps/nova-welcome/` — First-Boot & Post-Upgrade Setup Wizard (auto-detects Lite-GPU hardware profile and lets users pick built-in apps like **Helium Browser**, **Ghostty + `fish`**, and **Zed**).
  - `apps/nova-ext-studio/` — Built-in Extension IDE with 1-click templates, live crash-isolated sandbox preview, `<50 ms` zero-logout shell hot-reload, and `.novaext` export.
  - `apps/nova-store/` & `apps/nova-settings/` — Zero-GTK Arch/AUR/Flatpak/Extension Store and System Settings.
  - `apps/nova-photos/`, `apps/nova-player/`, `apps/nova-capture/` — Hardware GPU image viewer, MPRIS2 audio/video player, and Wayland screenshot/screen recorder.
  - `packaging/arch/PKGBUILD` & `scripts/install-nova-de.sh` — Arch package spec and 1-line binary installer.
- **`.github/workflows/build-arch-repo.yml`** — GitHub Actions Cloud CI building `.pkg.tar.zst` inside `archlinux:latest` and publishing a live `pacman` repo (`nova-os.db`) on GitHub Releases (`latest-repo`).
- **`web-os/` & `design-tokens/`** — Phase 1 interactive Web OS prototype (`npm run dev`).

## Cloud Build & 1-Line Arch Install (Zero Local Compiling)

1. Push this repo to a public GitHub repository (`main` branch) — GitHub Actions automatically compiles `nova-de` and publishes the `[nova-os]` binary repository under the `latest-repo` Release.
2. On your Arch Linux machine, install the prebuilt binaries in seconds:
   ```bash
   REPO="<your-github-username>/<repo-name>" ./linux-de/scripts/install-nova-de.sh --with-apps
   ```
3. Log out and select **NOVA Desktop** on your display manager (GDM / SDDM / greetd).
