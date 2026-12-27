"""The public guided demo uses synthetic, bounded and stateless execution."""

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


@pytest.mark.parametrize("scenario,count,witness", [
    ("duplicate_capture", 4, ["authorize", "capture", "capture"]),
    ("early_capture", 3, ["capture"]),
    ("duplicate_refund", 4, ["authorize", "capture", "refund", "refund"]),
])
def test_guided_repair(scenario, count, witness):
    response = client.post("/demo/guided/run", json={"scenario": scenario})
    assert response.status_code == 200
    data = response.json()
    assert data["before"]["violations"] == ["invalid_payment_transition"]
    assert data["after"]["violations"] == []
    assert data["after"]["final_state"] == "refunded"
    assert data["witness"] == witness
    assert data["original_event_count"] == count
    assert data["minimized_event_count"] == len(witness)
    assert data["resolved_violations"] == ["invalid_payment_transition"]
    assert data["introduced_violations"] == []
    assert data["regression_checks_passed"] and data["repaired"]
    assert not data["regression_detected"]


def test_trace_halts_and_preserves_blocked_state():
    response = client.post("/demo/guided/trace", json={
        "events": ["authorize", "capture", "capture", "refund"],
    })
    assert response.status_code == 200
    trace = response.json()
    assert [s["status"] for s in trace["steps"]] == ["applied", "applied", "blocked", "skipped"]
    assert trace["steps"][2]["before"] == trace["steps"][2]["after"] == "captured"
    assert trace["final_state"] == "captured"
    assert trace["seed"] == 42


@pytest.mark.parametrize("events,state", [
    ([], "created"),
    (["fail"], "failed"),
    (["authorize", "fail"], "failed"),
    (["authorize", "capture", "refund"], "refunded"),
])
def test_valid_sequences_reproducible(events, state):
    body = {"events": events}
    one = client.post("/demo/guided/trace", json=body).json()
    two = client.post("/demo/guided/trace", json=body).json()
    assert one == two
    assert one["final_state"] == state
    assert not one["violations"]


@pytest.mark.parametrize("payload", [
    {"events": ["authorize"] * 9}, {"events": ["unknown"]},
    {"events": ["authorize"], "amount_minor": 100000},
])
def test_trace_limits(payload):
    assert client.post("/demo/guided/trace", json=payload).status_code == 422


def test_invalid_scenario_rejected():
    assert client.post("/demo/guided/run", json={"scenario": "other"}).status_code == 422
