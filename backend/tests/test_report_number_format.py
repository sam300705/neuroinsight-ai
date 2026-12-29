from neuroinsight_api.reporting import _format_number


def test_scores_round_to_four_places() -> None:
    assert _format_number(0.9936123456, 4) == "0.9936"


def test_percentages_round_to_two_places() -> None:
    assert _format_number(1.0, 2) == "1.00"
    assert _format_number(12.3456789, 2) == "12.35"


def test_non_float_values_pass_through() -> None:
    assert _format_number(None, 2) is None
    assert _format_number(1234, 2) == 1234
    assert _format_number("n/a", 2) == "n/a"
