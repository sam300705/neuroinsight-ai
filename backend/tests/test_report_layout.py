import io

import numpy as np
from fpdf import FPDF
from PIL import Image

from neuroinsight_api.reporting import build_report

from test_bilingual_report import _analysis


def _png(width: int, height: int) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), (40, 40, 40)).save(buffer, format="PNG")
    return buffer.getvalue()


def test_report_images_start_at_left_margin(monkeypatch):
    """Regression: after multi_cell the cursor sits at the right margin, which pushed images off the page."""
    x_positions: list[float] = []
    original_image = FPDF.image

    def record_image(self, *args, **kwargs):
        x_positions.append(kwargs.get("x"))
        return original_image(self, *args, **kwargs)

    monkeypatch.setattr(FPDF, "image", record_image)
    # Non-square images, as produced for a 640x400 scan.
    build_report(
        _analysis(),
        grad_cam_png=_png(640, 400),
        segmentation_png=_png(640, 400),
        locale="en",
    )
    assert len(x_positions) == 2
    assert all(x is not None and x <= 15 for x in x_positions), x_positions
