"""
Abstract file storage layer.
Currently uses local filesystem; designed so cloud storage (S3, GCS) can be swapped in.
"""
import os
import shutil
import aiofiles
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
from app.core.config import settings
import uuid
import logging

logger = logging.getLogger(__name__)


class LocalFileStorage:
    def __init__(self, base_dir: str = None):
        self.base_dir = Path(base_dir or settings.UPLOAD_DIR)
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _safe_filename(self, filename: str) -> str:
        """Sanitize filename to prevent path traversal."""
        name = Path(filename).name
        # Remove any path separators or dangerous chars
        safe = "".join(c for c in name if c.isalnum() or c in "._- ")
        return safe or "uploaded_file"

    def generate_storage_path(self, user_id: str, original_filename: str) -> str:
        """Generate a unique storage path for a file."""
        safe_name = self._safe_filename(original_filename)
        unique_id = uuid.uuid4().hex[:12]
        filename = f"{unique_id}_{safe_name}"
        user_dir = self.base_dir / user_id
        user_dir.mkdir(parents=True, exist_ok=True)
        return str(user_dir / filename)

    async def save_upload(self, upload: UploadFile, user_id: str) -> tuple[str, int]:
        """
        Save an uploaded file. Returns (file_path, size_bytes).
        """
        file_path = self.generate_storage_path(user_id, upload.filename)
        size = 0
        async with aiofiles.open(file_path, "wb") as f:
            while chunk := await upload.read(65536):  # 64KB chunks
                await f.write(chunk)
                size += len(chunk)
        return file_path, size

    def delete_file(self, file_path: str) -> bool:
        """Delete a stored file."""
        try:
            path = Path(file_path)
            if path.exists() and path.is_file():
                path.unlink()
                return True
        except Exception as e:
            logger.error(f"Failed to delete file {file_path}: {e}")
        return False

    def file_exists(self, file_path: str) -> bool:
        return Path(file_path).exists()

    def get_file_size(self, file_path: str) -> int:
        try:
            return os.path.getsize(file_path)
        except OSError:
            return 0


# Singleton instance - swap this class to change storage backend
file_storage = LocalFileStorage()
