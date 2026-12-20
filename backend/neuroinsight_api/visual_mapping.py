"""Map model visualizations back to the original upload dimensions (blueprint Day 8).

The classifier works on a fixed square input, so its Grad-CAM comes back at that size.
Returning it unchanged would misalign the heatmap with a non-square scan.
"""

from __future__ import annotations

import base64
import binascii
import io

from PIL import Image

MAX_EDGE_PIXELS = 8192


def fit_png_to_size(png_base64: str, width: int, height: int) -> str:
    """Return the PNG (base64) scaled to exactly width x height; unchanged if it already matches."""
    if not (1 <= width <= MAX_EDGE_PIXELS and 1 <= height <= MAX_EDGE_PIXELS):
        raise ValueError("Original image dimensions are outside the supported range")
    try:
        source = Image.open(io.BytesIO(base64.b64decode(png_base64, validate=True)))
        source.load()
    except (binascii.Error, OSError) as exc:
        raise ValueError("Visualization is not a valid PNG") from exc
    if source.size == (width, height):
        return png_base64
    if source.mode not in {"L", "RGB", "RGBA"}:
        source = source.convert("RGBA")
    resized = source.resize((width, height), Image.Resampling.BILINEAR)
    buffer = io.BytesIO()
    resized.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")
