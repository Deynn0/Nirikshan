"""scripts/fetch_models.py — Download RapidOCR PP-OCRv3 ONNX model weights.

Run ONCE before first use:
    python scripts/fetch_models.py

After running this script, all OCR inference is strictly offline.
No network calls are made at inference time.

Models downloaded to backend/var/models/:
  - ch_PP-OCRv3_det.onnx   (shared text detector, ~2.3 MB)
  - en_PP-OCRv3_rec.onnx   (English recognizer, ~8.6 MB)
  - hi_PP-OCRv3_rec.onnx   (Hindi/Devanagari recognizer, ~8.6 MB)
  - hi_PP-OCRv3_dict.txt   (Devanagari character dictionary, 508 B)

Sources:
  - https://huggingface.co/SWHL/RapidOCR (PP-OCRv3 official RapidOCR ONNX)
  - https://huggingface.co/monkt/paddleocr-onnx (Hindi/Devanagari PP-OCRv3 ONNX & dict)
"""

from __future__ import annotations

import hashlib
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class ModelSpec:
    """Specification for a downloadable model artifact."""

    filename: str
    url: str
    sha256: str
    min_bytes: int


# ---------------------------------------------------------------------------
# Verified model registry
# ---------------------------------------------------------------------------
_MODELS: list[ModelSpec] = [
    ModelSpec(
        filename="ch_PP-OCRv3_det.onnx",
        url="https://huggingface.co/SWHL/RapidOCR/resolve/main/PP-OCRv3/ch_PP-OCRv3_det_infer.onnx",
        sha256="3439588c030faea393a54515f51e983d8e155b19a2e8aba7891934c1cf0de526",
        min_bytes=1_000_000,
    ),
    ModelSpec(
        filename="en_PP-OCRv3_rec.onnx",
        url="https://huggingface.co/SWHL/RapidOCR/resolve/main/PP-OCRv3/en_PP-OCRv3_rec_infer.onnx",
        sha256="ef7abd8bd3629ae57ea2c28b425c1bd258a871b93fd2fe7c433946ade9b5d9ea",
        min_bytes=1_000_000,
    ),
    ModelSpec(
        filename="hi_PP-OCRv3_rec.onnx",
        url="https://huggingface.co/monkt/paddleocr-onnx/resolve/main/languages/hindi/rec.onnx",
        sha256="43df175fa3c877fbf7bcc4e5bd1e203e24ec450cd3ea96c9e802c86e39a4d4cf",
        min_bytes=1_000_000,
    ),
    ModelSpec(
        filename="hi_PP-OCRv3_dict.txt",
        url="https://huggingface.co/monkt/paddleocr-onnx/resolve/main/languages/hindi/dict.txt",
        sha256="b5f1be6d8bbff1a19fb96c5d4ca96a423380234bb7d2ce0e07b5838adb4d18ea",
        min_bytes=100,
    ),
]

_MODELS_DIR = Path(__file__).resolve().parent.parent / "var" / "models"
_HTML_PREFIXES = (b"<!doctype", b"<html", b"<head", b"<?xml")


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _is_valid_artifact(path: Path, spec: ModelSpec) -> tuple[bool, str]:
    """Validate existence, non-empty size, non-HTML header, and SHA-256."""
    if not path.is_file():
        return False, "file missing"

    size = path.stat().st_size
    if size == 0:
        return False, "file is empty"
    if size < spec.min_bytes:
        return False, f"file too small ({size} bytes < {spec.min_bytes} bytes)"

    with path.open("rb") as f:
        header = f.read(64).lstrip().lower()
    if any(header.startswith(prefix) for prefix in _HTML_PREFIXES):
        return False, "file appears to be HTML/XML rather than a model artifact"

    actual_sha = _sha256_file(path)
    if actual_sha != spec.sha256:
        return False, f"SHA-256 mismatch (got {actual_sha[:12]}..., expected {spec.sha256[:12]}...)"

    return True, "ok"


def _download_file(spec: ModelSpec, dest: Path) -> None:
    tmp_path = dest.with_name(dest.name + ".tmp")
    if tmp_path.exists():
        tmp_path.unlink()

    print(f"  Downloading: {spec.filename}")
    print(f"  URL: {spec.url}")

    req = urllib.request.Request(spec.url, headers={"User-Agent": "nirikshan-fetch-models/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as response:  # noqa: S310
            status = getattr(response, "status", 200)
            if not (200 <= status < 300):
                raise RuntimeError(f"Unexpected HTTP status: {status}")

            content_type = (response.headers.get("Content-Type") or "").lower()
            if "text/html" in content_type:
                raise RuntimeError(f"Refusing HTML response (Content-Type: {content_type})")

            expected_len_hdr = response.headers.get("Content-Length")
            expected_len = int(expected_len_hdr) if expected_len_hdr and expected_len_hdr.isdigit() else 0

            downloaded = 0
            with tmp_path.open("wb") as out:
                while chunk := response.read(65536):
                    out.write(chunk)
                    downloaded += len(chunk)
                    if expected_len:
                        pct = downloaded / expected_len * 100
                        print(f"\r  Progress: {pct:.1f}%", end="", flush=True)

        if expected_len and downloaded != expected_len:
            raise RuntimeError(
                f"Incomplete download: got {downloaded} bytes, expected {expected_len} bytes"
            )

        valid, reason = _is_valid_artifact(tmp_path, spec)
        if not valid:
            raise RuntimeError(f"Downloaded file failed validation: {reason}")

        tmp_path.replace(dest)
        size_mb = downloaded / 1024 / 1024
        print(f"\r  Saved: {spec.filename} ({size_mb:.2f} MB, {downloaded} bytes)")
    except (urllib.error.URLError, urllib.error.HTTPError, OSError, RuntimeError) as exc:
        print(f"\n  FAILED to download {spec.filename}: {exc}", file=sys.stderr)
        if tmp_path.exists():
            tmp_path.unlink()
        raise


def main() -> None:
    _MODELS_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Model directory: {_MODELS_DIR}\n")

    any_failed = False
    for spec in _MODELS:
        dest = _MODELS_DIR / spec.filename
        valid, reason = _is_valid_artifact(dest, spec)
        if valid:
            size_mb = dest.stat().st_size / 1024 / 1024
            print(f"  Already present and valid: {spec.filename} ({size_mb:.2f} MB)")
            continue

        if dest.exists():
            print(f"  Invalid existing file {spec.filename} ({reason}) — re-downloading")
            dest.unlink()

        try:
            _download_file(spec, dest)
        except Exception:
            any_failed = True

    print()
    if any_failed:
        print("Some models failed to download. Check network connectivity.", file=sys.stderr)
        sys.exit(1)

    print("All OCR models ready. Runtime inference is now fully offline.")


if __name__ == "__main__":
    main()
