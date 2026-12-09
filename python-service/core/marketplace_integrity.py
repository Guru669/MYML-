from __future__ import annotations

import hashlib
from pathlib import Path
from urllib.parse import urlsplit

MAX_ARTIFACT_BYTES = 1024 * 1024 * 1024


def hash_model_artifact(model_path: str, storage_dir: str | Path) -> dict:
    if not isinstance(model_path, str) or not model_path.strip():
        raise ValueError("A model artifact path is required")

    root = Path(storage_dir).resolve()
    parsed = urlsplit(model_path)
    requested_path = parsed.path if parsed.scheme in {"http", "https"} else model_path
    requested = Path(requested_path)
    candidate = requested if requested.is_absolute() else root / requested.name
    candidate = candidate.resolve()
    try:
        candidate.relative_to(root)
    except ValueError as error:
        candidate = (root / requested.name).resolve()
        try:
            candidate.relative_to(root)
        except ValueError:
            raise ValueError("Model artifact path is outside the model storage directory") from error

    if not candidate.is_file():
        raise ValueError("Model artifact was not found in the model storage directory")

    stat = candidate.stat()
    if stat.st_size > MAX_ARTIFACT_BYTES:
        raise ValueError("Model artifact exceeds the 1 GiB integrity-verification limit")

    digest = hashlib.sha256()
    size_bytes = 0
    with candidate.open("rb") as artifact:
        while chunk := artifact.read(1024 * 1024):
            size_bytes += len(chunk)
            if size_bytes > MAX_ARTIFACT_BYTES:
                raise ValueError("Model artifact exceeded the 1 GiB integrity-verification limit")
            digest.update(chunk)

    if size_bytes != stat.st_size:
        raise ValueError("Model artifact changed while its integrity was being checked")
    return {"sha256": digest.hexdigest(), "sizeBytes": size_bytes}
