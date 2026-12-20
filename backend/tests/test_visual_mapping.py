import base64
import io

import numpy as np
import pytest
from PIL import Image

from neuroinsight_api.visual_mapping import fit_png_to_size

from test_app import app, client


def _png_b64(width: int, height: int, mode: str = "L") -> str:
    image = Image.new(mode, (width, height), 128 if mode == "L" else (128, 64, 32))
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _decoded_size(encoded: str) -> tuple[int, int]:
    return Image.open(io.BytesIO(base64.b64decode(encoded, validate=True))).size


def non_square_upload(width: int, height: int) -> bytes:
    """A brain-like ellipse on a dark background, so the upload passes MRI plausibility checks."""
    y, x = np.ogrid[:height, :width]
    radius = np.sqrt(((x - (width - 1) / 2) / (width * 0.38)) ** 2 + ((y - (height - 1) / 2) / (height * 0.44)) ** 2)
    pixels = np.zeros((height, width), dtype=np.uint8)
    inside = radius <= 1
    pixels[inside] = np.clip(205 - radius[inside] * 145 + 18 * np.cos(x.repeat(height, axis=0)[inside] / 7), 18, 230)
    output = io.BytesIO()
    Image.fromarray(pixels, mode="L").save(output, format="PNG")
    return output.getvalue()


def test_matching_size_is_returned_unchanged():
    encoded = _png_b64(160, 96)
    assert fit_png_to_size(encoded, 160, 96) == encoded


def test_square_visualization_is_scaled_to_non_square_original():
    encoded = _png_b64(320, 320, mode="RGB")
    fitted = fit_png_to_size(encoded, 640, 400)
    assert _decoded_size(fitted) == (640, 400)


def test_grayscale_and_palette_inputs_are_accepted():
    assert _decoded_size(fit_png_to_size(_png_b64(320, 320, "L"), 200, 150)) == (200, 150)
    palette = Image.new("P", (64, 64))
    buffer = io.BytesIO()
    palette.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    assert _decoded_size(fit_png_to_size(encoded, 100, 50)) == (100, 50)


@pytest.mark.parametrize("bad", ["not base64!!", base64.b64encode(b"not a png").decode()])
def test_invalid_visualization_is_rejected(bad):
    with pytest.raises(ValueError):
        fit_png_to_size(bad, 64, 64)


@pytest.mark.parametrize("width,height", [(0, 10), (10, 0), (8193, 10)])
def test_out_of_range_dimensions_are_rejected(width, height):
    with pytest.raises(ValueError):
        fit_png_to_size(_png_b64(8, 8), width, height)


def test_analyze_returns_gradcam_at_original_non_square_size(monkeypatch):
    width, height = 160, 96
    mask = _png_b64(width, height)
    overlay = _png_b64(width, height, mode="RGB")

    class SquareGradCamWorker:
        def predict(self, _payload):
            return {
                "class": "glioma",
                "confidence": 0.95,
                "final_label": "glioma",
                "tumor_detected": True,
                "needs_review": False,
                "review_reasons": [],
                "mask_uncertain": False,
                "mask_notes": [],
                "image": {"width": width, "height": height},
                "bbox": {"x_min": 40, "y_min": 20, "x_max": 119, "y_max": 75},
                "tumor_area_px": 1200,
                "tumor_pct_of_image": round(1200 / (width * height) * 100, 2),
                "tumor_pct_of_brain": 20.0,
                "mask_png_base64": mask,
                "overlay_png_base64": overlay,
                # The classifier works on a fixed square input, so Grad-CAM arrives square.
                "gradcam_png_base64": _png_b64(320, 320, mode="RGB"),
            }

    monkeypatch.setattr(app.state, "classifier", SquareGradCamWorker(), raising=False)
    monkeypatch.setenv("ANALYSIS_RECEIPT_SECRET", "test-secret-for-visual-mapping-only")
    response = client.post(
        "/api/v1/analyze",
        data={"mode": "classification"},
        files={"file": ("non_square.png", non_square_upload(width, height), "image/png")},
    )
    assert response.status_code == 200
    body = response.json()
    assert _decoded_size(body["grad_cam_png_base64"]) == (width, height)
    assert _decoded_size(body["finding"]["mask_png_base64"]) == (width, height)
    assert _decoded_size(body["finding"]["overlay_png_base64"]) == (width, height)
