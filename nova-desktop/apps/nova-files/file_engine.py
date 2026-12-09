"""File system operations, Trash management, and SHA-256 hashing for nova-files."""

from __future__ import annotations

import hashlib
import mimetypes
import os
import shutil
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import List, Optional, Tuple

import gi

gi.require_version("Gio", "2.0")
from gi.repository import Gio

TRASH_FILES = Path.home() / ".local" / "share" / "Trash" / "files"
TRASH_INFO = Path.home() / ".local" / "share" / "Trash" / "info"


@dataclass
class FileItem:
    name: str
    path: Path
    is_dir: bool
    size: int
    modified: float
    mime_type: str
    icon_name: str
    is_hidden: bool

    @property
    def modified_str(self) -> str:
        dt = datetime.fromtimestamp(self.modified)
        return dt.strftime("%b %d, %Y, %H:%M")

    @property
    def size_str(self) -> str:
        if self.is_dir:
            return "--"
        return format_size(self.size)


def format_size(num_bytes: int) -> str:
    """Format byte counts in macOS Finder style (KB, MB, GB)."""
    if num_bytes < 1024:
        return f"{num_bytes} B"
    for unit in ("KB", "MB", "GB", "TB"):
        num_bytes_f = num_bytes / 1024.0
        if num_bytes_f < 1024.0 or unit == "TB":
            return f"{num_bytes_f:.1f} {unit}"
        num_bytes = int(num_bytes_f)
    return f"{num_bytes} B"


def _icon_for_path(path: Path, is_dir: bool, mime_type: str) -> str:
    if is_dir:
        name_l = path.name.lower()
        special = {
            "desktop": "user-desktop",
            "documents": "folder-documents",
            "downloads": "folder-download",
            "music": "folder-music",
            "pictures": "folder-pictures",
            "videos": "folder-videos",
        }
        return special.get(name_l, "folder")
    if mime_type.startswith("image/"):
        return "image-x-generic"
    if mime_type.startswith("audio/"):
        return "audio-x-generic"
    if mime_type.startswith("video/"):
        return "video-x-generic"
    if mime_type in ("application/pdf",):
        return "application-pdf"
    if mime_type.startswith("text/") or path.suffix in (".py", ".js", ".ts", ".json", ".md", ".sh", ".css"):
        return "text-x-generic"
    if mime_type in ("application/zip", "application/x-tar", "application/gzip", "application/x-xz"):
        return "package-x-generic"
    return "text-x-generic"


def list_directory(
    directory: Path,
    show_hidden: bool = False,
    search_query: str = "",
) -> List[FileItem]:
    """List files and folders in directory, directories first, sorted by name."""
    items: List[FileItem] = []
    q = search_query.strip().lower()
    if not directory.exists() or not directory.is_dir():
        return items

    try:
        with os.scandir(directory) as it:
            for entry in it:
                name = entry.name
                is_hidden = name.startswith(".")
                if is_hidden and not show_hidden:
                    continue
                if q and q not in name.lower():
                    continue
                try:
                    stat = entry.stat(follow_symlinks=False)
                    is_dir = entry.is_dir(follow_symlinks=True)
                    p = Path(entry.path)
                    mime, _ = mimetypes.guess_type(name)
                    mime_type = "inode/directory" if is_dir else (mime or "application/octet-stream")
                    items.append(
                        FileItem(
                            name=name,
                            path=p,
                            is_dir=is_dir,
                            size=0 if is_dir else stat.st_size,
                            modified=stat.st_mtime,
                            mime_type=mime_type,
                            icon_name=_icon_for_path(p, is_dir, mime_type),
                            is_hidden=is_hidden,
                        )
                    )
                except OSError:
                    continue
    except PermissionError:
        return []

    items.sort(key=lambda x: (not x.is_dir, x.name.lower()))
    return items


def compute_sha256(path: Path) -> str:
    """Compute SHA-256 hex digest of a file."""
    if not path.is_file():
        return "N/A (Directory)"
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(1024 * 256)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def move_to_trash(path: Path) -> Tuple[bool, str]:
    """Move a file or directory to Trash via Gio, with fallback."""
    try:
        gfile = Gio.File.new_for_path(str(path))
        ok = gfile.trash(None)
        if ok:
            return True, f"Moved '{path.name}' to Trash"
    except Exception:
        pass

    try:
        TRASH_FILES.mkdir(parents=True, exist_ok=True)
        TRASH_INFO.mkdir(parents=True, exist_ok=True)
        dest = TRASH_FILES / path.name
        counter = 1
        while dest.exists():
            dest = TRASH_FILES / f"{path.stem}_{counter}{path.suffix}"
            counter += 1
        shutil.move(str(path), str(dest))
        info_file = TRASH_INFO / f"{dest.name}.trashinfo"
        info_file.write_text(
            f"[Trash Info]\nPath={path}\nDeletionDate={datetime.now().strftime('%Y-%m-%dT%H:%M:%S')}\n",
            encoding="utf-8",
        )
        return True, f"Moved '{path.name}' to Trash"
    except Exception as exc:
        return False, str(exc)


def empty_trash() -> Tuple[bool, str]:
    """Empty ~/.local/share/Trash/files and info."""
    try:
        for folder in (TRASH_FILES, TRASH_INFO):
            if folder.exists():
                for child in folder.iterdir():
                    if child.is_dir():
                        shutil.rmtree(child, ignore_errors=True)
                    else:
                        child.unlink(missing_ok=True)
        return True, "Trash emptied"
    except Exception as exc:
        return False, str(exc)


def create_folder(parent: Path, name: str) -> Tuple[bool, Optional[Path], str]:
    """Create a new folder inside parent."""
    target = parent / name
    try:
        target.mkdir(parents=False, exist_ok=False)
        return True, target, f"Created '{name}'"
    except Exception as exc:
        return False, None, str(exc)


def rename_item(path: Path, new_name: str) -> Tuple[bool, Optional[Path], str]:
    """Rename a file or directory."""
    target = path.parent / new_name
    try:
        path.rename(target)
        return True, target, f"Renamed to '{new_name}'"
    except Exception as exc:
        return False, None, str(exc)


def get_mounted_volumes() -> List[Tuple[str, Path, str]]:
    """Return list of (name, mount_path, icon_name) for mounted volumes."""
    mounts: List[Tuple[str, Path, str]] = []
    try:
        monitor = Gio.VolumeMonitor.get()
        for m in monitor.get_mounts():
            root = m.get_root()
            if root is None:
                continue
            p = root.get_path()
            if p:
                mounts.append((m.get_name(), Path(p), "drive-harddisk"))
    except Exception:
        pass
    return mounts
