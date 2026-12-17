import pytest

from app.services.excel import evaluate_formula as ev, parse_ref, ref_name, Sheet

DATA = {"A1": 10, "A2": 20, "A3": 30, "B1": "text", "B2": None}


@pytest.mark.parametrize("formula,expected", [
    ("=SUM(A1:A3)", 60), ("=AVERAGE(A1:A3)", 20), ("=MIN(A1:A3)", 10), ("=MAX(A1:A3)", 30), ("=COUNT(A1:B3)", 3), ("=COUNTA(A1:B3)", 4),
    ("=COUNTBLANK(A1:B3)", 2), ("=IF(A1>5,\"big\",\"small\")", "big"), ("=IF(A1>50,1,2)", 2), ("=SUM(A1,A2,5)", 35), ("=A1+A2*2", 50),
    ("=(A1+A2)*2", 60), ("=2^3", 8), ("=-A1", -10), ("=50%", 0.5), ("=\"a\"&\"b\"", "ab"), ("=ROUND(2.345,2)", 2.35), ("=ROUND(-2.5,0)", -3),
    ("=COUNTIF(A1:A3,\">15\")", 2), ("=COUNTIF(B1:B2,\"text\")", 1), ("=IF(A1=10,\"yes\",\"no\")", "yes"), ("=sum(a1:a3)", 60), ("=A1<>A2", True),
])
def test_formulas(formula, expected):
    assert ev(formula, DATA) == expected


@pytest.mark.parametrize("formula,error", [
    ("=1/0", "#DIV/0!"), ("=AVERAGE(B2:B2)", "#DIV/0!"), ("=FOO(1)", "#NAME?"), ("=A1+B1", "#VALUE!"), ("=SUM(", "#VALUE!"), ("=ZZ99", "#REF!"), ("=1+", "#VALUE!"),
])
def test_errors_are_values_not_exceptions(formula, error):
    assert ev(formula, DATA) == error


def test_if_does_not_evaluate_the_unused_branch():
    assert ev("=IF(A1>5,\"ok\",1/0)", DATA) == "ok"


def test_circular_reference_detected():
    assert Sheet({"A1": "=B1", "B1": "=A1"}).value("A1") == "#CIRC!"
    assert Sheet({"A1": "=A1+1"}).value("A1") == "#CIRC!"


def test_errors_propagate_to_dependants():
    assert Sheet({"A1": "=1/0", "A2": "=A1+1"}).value("A2") == "#DIV/0!"


def test_no_code_execution():
    for evil in ("=__import__('os').system('echo hi')", "=open('x')", "=eval('1')", "=A1.__class__", "=SUM(A1:A3);import os"):
        assert str(ev(evil, DATA)).startswith("#")


def test_limits():
    assert ev("=" + "1+" * 400 + "1") == "#VALUE!"  # over the formula length cap
    assert Sheet({"A99": 1}).raw == {}  # outside the supported grid is ignored


def test_reference_helpers():
    assert parse_ref("$B$12") == (2, 12) and ref_name(27, 3) == "AA3" and parse_ref("12B") is None
