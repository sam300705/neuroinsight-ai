"""Blueprint 11 'unauthorized asset access' check (E11).

The v3.2 API returns the mask, overlay and Grad-CAM inline as base64 in the JSON response.
There are no asset routes. These tests fail if an asset route is added without an
authorization design (Kumar's decision Q1 / S3), so the change cannot slip in silently.
"""

import pytest
from fastapi.testclient import TestClient

from neuroinsight_api import app as app_module

client = TestClient(app_module.app)

BLUEPRINT_ASSET_PATHS = [
    "/api/v1/predictions/run-1/assets/mask",
    "/api/v1/predictions/run-1/assets/overlay",
    "/api/v1/predictions/run-1/assets/gradcam",
    "/api/v1/scans/run-1/assets/mask",
]


@pytest.mark.parametrize("path", BLUEPRINT_ASSET_PATHS)
def test_blueprint_asset_routes_are_not_served(path):
    assert client.get(path).status_code == 404


@pytest.mark.parametrize("path", [
    "/api/v1/predictions/..%2F..%2Fetc/assets/mask",
    "/api/v1/predictions/%2e%2e/assets/overlay",
])
def test_encoded_traversal_in_asset_paths_is_not_served(path):
    response = client.get(path)
    assert response.status_code in {400, 404}
