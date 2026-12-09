"""Backend for NOVA App Store: Arch pacman, AUR yay, Flathub, and GNOME Extensions."""

from __future__ import annotations

import json
import shutil
import subprocess
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Callable, List, Optional

@dataclass
class StorePackage:
    id: str
    name: str
    summary: str
    category: str  # Discover, Create, Work, Play, Develop, Extensions
    source: str    # pacman, aur, flathub, extension
    pkg_name: str
    icon_name: str = "application-x-executable"
    installed: bool = False
    version: str = ""


CURATED_APPS: List[StorePackage] = [
    StorePackage("firefox", "Firefox", "Fast, private web browser by Mozilla", "Discover", "pacman", "firefox", "firefox"),
    StorePackage("chromium", "Chromium", "Open-source web browser", "Discover", "pacman", "chromium", "chromium"),
    StorePackage("gimp", "GIMP", "GNU Image Manipulation Program", "Create", "pacman", "gimp", "gimp"),
    StorePackage("inkscape", "Inkscape", "Vector graphics editor", "Create", "pacman", "inkscape", "inkscape"),
    StorePackage("blender", "Blender", "3D creation suite", "Create", "pacman", "blender", "blender"),
    StorePackage("obs", "OBS Studio", "Live streaming and screen recording", "Create", "flathub", "com.obsproject.Studio", "com.obsproject.Studio"),
    StorePackage("libreoffice", "LibreOffice", "Full office productivity suite", "Work", "pacman", "libreoffice-fresh", "libreoffice-writer"),
    StorePackage("obsidian", "Obsidian", "Knowledge base and markdown notes", "Work", "flathub", "md.obsidian.Obsidian", "accessories-text-editor"),
    StorePackage("vlc", "VLC Media Player", "Play almost any audio or video format", "Play", "pacman", "vlc", "vlc"),
    StorePackage("steam", "Steam", "PC gaming platform and storefront", "Play", "pacman", "steam", "steam"),
    StorePackage("vscode", "Visual Studio Code", "Code editor (AUR binary)", "Develop", "aur", "visual-studio-code-bin", "accessories-text-editor"),
    StorePackage("neovim", "Neovim", "Hyperextensible Vim-based text editor", "Develop", "pacman", "neovim", "utilities-terminal"),
    StorePackage("git", "Git", "Distributed version control system", "Develop", "pacman", "git", "utilities-terminal"),
    StorePackage("ext-blur", "Blur my Shell", "Liquid glass blur for GNOME Shell", "Extensions", "extension", "blur-my-shell@aunetx", "preferences-desktop-effects"),
    StorePackage("ext-clipboard", "Clipboard Indicator", "Clipboard history in the menu bar", "Extensions", "extension", "clipboard-indicator@tudmotu.com", "edit-paste"),
]


def has_tool(name: str) -> bool:
    return shutil.which(name) is not None


def check_installed(pkg: StorePackage) -> bool:
    try:
        if pkg.source in ("pacman", "aur") and has_tool("pacman"):
            r = subprocess.run(["pacman", "-Qq", pkg.pkg_name], capture_output=True, text=True, timeout=3)
            return r.returncode == 0
        if pkg.source == "flathub" and has_tool("flatpak"):
            r = subprocess.run(["flatpak", "info", pkg.pkg_name], capture_output=True, text=True, timeout=4)
            return r.returncode == 0
        if pkg.source == "extension" and has_tool("gnome-extensions"):
            r = subprocess.run(["gnome-extensions", "info", pkg.pkg_name], capture_output=True, text=True, timeout=3)
            return r.returncode == 0
    except Exception:
        pass
    return False


def get_curated_with_status() -> List[StorePackage]:
    out: List[StorePackage] = []
    for app in CURATED_APPS:
        copy = StorePackage(**app.__dict__)
        copy.installed = check_installed(copy)
        out.append(copy)
    return out


def search_packages(query: str, source_filter: str = "all") -> List[StorePackage]:
    q = query.strip()
    if not q:
        apps = get_curated_with_status()
        if source_filter != "all":
            return [a for a in apps if a.source == source_filter]
        return apps

    results: List[StorePackage] = []

    if source_filter in ("all", "pacman") and has_tool("pacman"):
        try:
            r = subprocess.run(["pacman", "-Ss", q], capture_output=True, text=True, timeout=8)
            lines = r.stdout.splitlines()
            for i in range(0, len(lines) - 1, 2):
                head = lines[i].strip()
                desc = lines[i + 1].strip() if i + 1 < len(lines) else ""
                if "/" in head:
                    parts = head.split()
                    repo_pkg = parts[0].split("/", 1)[1]
                    ver = parts[1] if len(parts) > 1 else ""
                    installed = "[installed]" in head
                    results.append(
                        StorePackage(
                            id=f"pacman-{repo_pkg}",
                            name=repo_pkg,
                            summary=desc,
                            category="Discover",
                            source="pacman",
                            pkg_name=repo_pkg,
                            icon_name="package-x-generic",
                            installed=installed,
                            version=ver,
                        )
                    )
                if len(results) >= 24:
                    break
        except Exception:
            pass

    if source_filter in ("all", "aur") and has_tool("yay"):
        try:
            r = subprocess.run(["yay", "-Ss", "--aur", q], capture_output=True, text=True, timeout=10)
            lines = r.stdout.splitlines()
            for i in range(0, len(lines) - 1, 2):
                head = lines[i].strip()
                desc = lines[i + 1].strip() if i + 1 < len(lines) else ""
                if head.startswith("aur/"):
                    parts = head.split()
                    pkg_name = parts[0].split("/", 1)[1]
                    ver = parts[1] if len(parts) > 1 else ""
                    results.append(
                        StorePackage(
                            id=f"aur-{pkg_name}",
                            name=pkg_name,
                            summary=desc,
                            category="Discover",
                            source="aur",
                            pkg_name=pkg_name,
                            icon_name="package-x-generic",
                            installed="[installed]" in head,
                            version=ver,
                        )
                    )
                if len(results) >= 40:
                    break
        except Exception:
            pass

    if source_filter in ("all", "flathub") and has_tool("flatpak"):
        try:
            r = subprocess.run(["flatpak", "search", "--columns=name,description,application,version", q], capture_output=True, text=True, timeout=10)
            for line in r.stdout.splitlines()[:15]:
                cols = line.split("\t")
                if len(cols) >= 3:
                    results.append(
                        StorePackage(
                            id=f"flatpak-{cols[2]}",
                            name=cols[0],
                            summary=cols[1],
                            category="Discover",
                            source="flathub",
                            pkg_name=cols[2],
                            icon_name="application-x-executable",
                            version=cols[3] if len(cols) > 3 else "",
                        )
                    )
        except Exception:
            pass

    if source_filter in ("all", "extension"):
        try:
            url = f"https://extensions.gnome.org/extension-query/?search={urllib.parse.quote(q)}&page=1"
            req = urllib.request.Request(url, headers={"User-Agent": "NOVA-Store/27.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for ext in data.get("extensions", [])[:10]:
                uuid = ext.get("uuid", "")
                if uuid:
                    results.append(
                        StorePackage(
                            id=f"ext-{uuid}",
                            name=ext.get("name", uuid),
                            summary=(ext.get("description") or "").splitlines()[0][:100],
                            category="Extensions",
                            source="extension",
                            pkg_name=uuid,
                            icon_name="preferences-desktop-effects",
                        )
                    )
        except Exception:
            pass

    if not results:
        ql = q.lower()
        results = [a for a in get_curated_with_status() if ql in a.name.lower() or ql in a.summary.lower()]

    return results


def list_updates() -> List[StorePackage]:
    updates: List[StorePackage] = []
    if has_tool("pacman"):
        try:
            r = subprocess.run(["pacman", "-Qu"], capture_output=True, text=True, timeout=6)
            for line in r.stdout.splitlines():
                parts = line.split()
                if parts:
                    updates.append(
                        StorePackage(
                            id=f"upd-{parts[0]}",
                            name=parts[0],
                            summary=" ".join(parts[1:]) if len(parts) > 1 else "Update available",
                            category="Updates",
                            source="pacman",
                            pkg_name=parts[0],
                            installed=True,
                        )
                    )
        except Exception:
            pass
    return updates


def build_install_command(pkg: StorePackage) -> Optional[List[str]]:
    if pkg.source == "pacman":
        return ["pkexec", "pacman", "-S", "--noconfirm", pkg.pkg_name]
    if pkg.source == "aur":
        if has_tool("yay"):
            return ["yay", "-S", "--noconfirm", pkg.pkg_name]
        if has_tool("paru"):
            return ["paru", "-S", "--noconfirm", pkg.pkg_name]
        return None
    if pkg.source == "flathub":
        return ["flatpak", "install", "-y", "flathub", pkg.pkg_name]
    if pkg.source == "extension":
        return ["gnome-extensions", "enable", pkg.pkg_name]
    return None


def build_remove_command(pkg: StorePackage) -> Optional[List[str]]:
    if pkg.source in ("pacman", "aur"):
        return ["pkexec", "pacman", "-Rns", "--noconfirm", pkg.pkg_name]
    if pkg.source == "flathub":
        return ["flatpak", "uninstall", "-y", pkg.pkg_name]
    if pkg.source == "extension":
        return ["gnome-extensions", "disable", pkg.pkg_name]
    return None


def run_package_command(
    cmd: List[str],
    on_log: Callable[[str], None],
    on_done: Callable[[bool], None],
) -> None:
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        assert proc.stdout is not None
        for line in proc.stdout:
            on_log(line.rstrip())
        rc = proc.wait()
        on_done(rc == 0)
    except Exception as exc:
        on_log(f"Error: {exc}")
        on_done(False)
