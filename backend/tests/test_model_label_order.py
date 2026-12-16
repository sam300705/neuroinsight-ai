import json
from pathlib import Path

# Locked by the ML owner (Model Facts v2, 12 Dec 2026). Never sort alphabetically.
LOCKED_CLASS_ORDER = ["glioma", "meningioma", "no_tumor", "pituitary"]
REPO_ROOT = Path(__file__).resolve().parents[2]


def test_model_registry_labels_match_locked_class_order():
    registry = json.loads((REPO_ROOT / "configs" / "model-registry.json").read_text(encoding="utf-8"))
    assert registry["classification"]["labels"] == LOCKED_CLASS_ORDER


def test_locked_class_order_matches_the_training_label_list():
    source = (REPO_ROOT / "ml" / "train_brisc_classifier.py").read_text(encoding="utf-8")
    assert f"LABELS = {LOCKED_CLASS_ORDER!r}".replace("'", '"') in source.replace("'", '"')
