"""Wallpaper service: Wallhaven 4K API (zero-key), Bing Daily, and curated macOS 27."""

from __future__ import annotations

import json
import os
import tempfile
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import gi

gi.require_version("Gio", "2.0")
from gi.repository import Gio

CACHE_DIR = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "nova-desktop" / "wallpapers"
LOCAL_WALLPAPER_DIR = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share")) / "nova-desktop" / "wallpapers"
SYSTEM_WALLPAPER_DIR = Path("/usr/share/backgrounds/nova-desktop")


@dataclass
class WallpaperItem:
    id: str
    title: str
    source: str  # "curated" | "wallhaven" | "bing"
    thumb_url: str
    full_url: str
    local_path: Optional[Path] = None
    accent_hex: str = "#007AFF"
    resolution: str = "3840×2160"


CURATED_SPEC = [
    ("macos27-tahoe", "macOS 27 Tahoe", "#007AFF", "#0a3d7a", "#38bdf8"),
    ("macos27-iridescence", "Liquid Glass Iridescence", "#5E5CE6", "#312e81", "#c084fc"),
    ("sequoia-sunrise", "Sequoia Sunrise", "#FF9500", "#7c2d12", "#fbbf24"),
    ("sonoma-horizon", "Sonoma Horizon", "#34C759", "#064e3b", "#34d399"),
    ("studio-pro", "Studio Pro", "#8E8E93", "#18181b", "#3f3f46"),
]


def _ensure_curated_svg(wp_id: str, c1: str, c2: str) -> Path:
    """Return system wallpaper if bundled, else generate a crisp SVG gradient wallpaper."""
    for ext in (".jpg", ".png", ".webp", ".svg"):
        sys_p = SYSTEM_WALLPAPER_DIR / f"{wp_id}{ext}"
        if sys_p.exists():
            return sys_p

    try:
        LOCAL_WALLPAPER_DIR.mkdir(parents=True, exist_ok=True)
        out = LOCAL_WALLPAPER_DIR / f"{wp_id}.svg"
    except OSError:
        fallback_dir = Path(tempfile.gettempdir()) / "nova-desktop" / "wallpapers"
        fallback_dir.mkdir(parents=True, exist_ok=True)
        out = fallback_dir / f"{wp_id}.svg"
    if not out.exists():
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="3840" height="2160" viewBox="0 0 3840 2160">'
            "<defs>"
            f'<linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">'
            f'<stop offset="0%" stop-color="{c1}"/>'
            f'<stop offset="100%" stop-color="{c2}"/>'
            "</linearGradient>"
            '<radialGradient id="orb" cx="65%" cy="35%" r="55%">'
            '<stop offset="0%" stop-color="rgba(255,255,255,0.38)"/>'
            '<stop offset="100%" stop-color="rgba(255,255,255,0.0)"/>'
            "</radialGradient>"
            "</defs>"
            '<rect width="3840" height="2160" fill="url(#g)"/>'
            '<rect width="3840" height="2160" fill="url(#orb)"/>'
            "</svg>"
        )
        out.write_text(svg, encoding="utf-8")
    return out


def get_curated_wallpapers() -> List[WallpaperItem]:
    items: List[WallpaperItem] = []
    for wp_id, title, accent, c1, c2 in CURATED_SPEC:
        p = _ensure_curated_svg(wp_id, c1, c2)
        items.append(
            WallpaperItem(
                id=wp_id,
                title=title,
                source="curated",
                thumb_url=str(p),
                full_url=str(p),
                local_path=p,
                accent_hex=accent,
                resolution="Dynamic 4K",
            )
        )
    return items


def fetch_wallhaven_4k(query: str = "landscape") -> List[WallpaperItem]:
    """Fetch 4K wallpapers from Wallhaven public API (no API key required)."""
    params = urllib.parse.urlencode(
        {
            "q": query.strip() or "landscape",
            "purity": "100",
            "atleast": "3840x2160",
            "sorting": "toplist",
            "page": "1",
        }
    )
    url = f"https://wallhaven.cc/api/v1/search?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "NOVA-Desktop/27.0"})
    with urllib.request.urlopen(req, timeout=12) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    results: List[WallpaperItem] = []
    for entry in data.get("data", [])[:18]:
        wid = entry.get("id", "")
        thumbs = entry.get("thumbs", {})
        thumb = thumbs.get("large") or thumbs.get("original") or ""
        full = entry.get("path", "")
        res = entry.get("resolution", "3840×2160")
        colors = entry.get("colors", [])
        accent = colors[0] if colors else "#007AFF"
        if wid and thumb and full:
            results.append(
                WallpaperItem(
                    id=f"wh-{wid}",
                    title=f"Wallhaven {wid}",
                    source="wallhaven",
                    thumb_url=thumb,
                    full_url=full,
                    accent_hex=accent,
                    resolution=res,
                )
            )
    return results


def fetch_bing_daily(count: int = 8) -> List[WallpaperItem]:
    """Fetch Bing Daily UHD wallpapers (no API key required)."""
    url = f"https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n={count}&mkt=en-US"
    req = urllib.request.Request(url, headers={"User-Agent": "NOVA-Desktop/27.0"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    results: List[WallpaperItem] = []
    for idx, img in enumerate(data.get("images", [])):
        urlbase = img.get("urlbase", "")
        if not urlbase:
            continue
        title = img.get("title") or img.get("copyright", "Bing Daily").split("(")[0].strip()
        thumb = f"https://www.bing.com{urlbase}_640x360.jpg"
        full = f"https://www.bing.com{urlbase}_UHD.jpg"
        results.append(
            WallpaperItem(
                id=f"bing-{idx}-{img.get('startdate', '')}",
                title=title[:42],
                source="bing",
                thumb_url=thumb,
                full_url=full,
                resolution="UHD 4K",
            )
        )
    return results


def download_to_cache(url: str, filename: str) -> Path:
    """Download remote image to local cache if not already present."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    target = CACHE_DIR / filename
    if target.exists() and target.stat().st_size > 1024:
        return target
    req = urllib.request.Request(url, headers={"User-Agent": "NOVA-Desktop/27.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        target.write_bytes(resp.read())
    return target


def apply_wallpaper(item: WallpaperItem) -> Path:
    """Download if needed and set GNOME/NOVA desktop background via Gio.Settings."""
    if item.local_path and item.local_path.exists():
        local_file = item.local_path
    else:
        ext = Path(urllib.parse.urlparse(item.full_url).path).suffix or ".jpg"
        local_file = download_to_cache(item.full_url, f"{item.id}{ext}")

    uri = local_file.as_uri()
    try:
        bg = Gio.Settings.new("org.gnome.desktop.background")
        bg.set_string("picture-uri", uri)
        bg.set_string("picture-uri-dark", uri)
        bg.set_string("picture-options", "zoom")
    except Exception:
        pass
    return local_file
