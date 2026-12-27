"""Bounded, stateless recruiter demo backed by existing domain services."""

from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import NAMESPACE_URL, uuid5

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from app.domain.enums.payment import PaymentEvent
from app.domain.models.payment import Payment, PaymentOrder
from app.domain.models.payment_simulation import PaymentSimulation, SimulationEvent
from app.domain.models.verification_snapshot import VerificationSnapshot
from app.domain.services.counterexample_shrinker import CounterexampleShrinker
from app.domain.services.payment_simulation_runner import PaymentSimulationRunner
from app.domain.services.payment_state_machine import (
    InvalidOrderTransition,
    InvalidPaymentTransition,
)
from app.domain.services.verification import VerificationService
from app.domain.services.verification_comparison import VerificationComparisonService

router = APIRouter(prefix="/demo/guided", tags=["guided-demo"])
Event = Literal["authorize", "capture", "refund", "fail"]
Scenario = Literal["duplicate_capture", "early_capture", "duplicate_refund"]
SEED = 42
AMOUNT_MINOR = 5000
START = datetime(2026, 1, 1, tzinfo=UTC)
RULE = "invalid_payment_transition"


class TraceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    events: list[Event] = Field(max_length=8)


class ScenarioRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    scenario: Scenario = "duplicate_capture"


class TraceStep(BaseModel):
    event: str
    before: str
    after: str
    status: Literal["applied", "blocked", "skipped"]
    reason: str | None = None


class TraceResult(BaseModel):
    simulation_id: str
    seed: int
    amount_minor: int
    currency: str
    final_state: str
    final_order_state: str
    steps: list[TraceStep]
    violations: list[str]


class GuidedResult(BaseModel):
    scenario: Scenario
    rule: str
    repair: str
    before: TraceResult
    after: TraceResult
    witness: list[str]
    original_event_count: int
    minimized_event_count: int
    verification_id: str
    regression_checks_passed: bool
    regression_detected: bool
    resolved_violations: list[str]
    introduced_violations: list[str]
    repaired: bool


SCENARIOS: dict[str, tuple[list[Event], list[Event], str, str]] = {
    "duplicate_capture": (
        ["authorize", "capture", "capture", "refund"],
        ["authorize", "capture", "refund"],
        "Capture requires an authorized payment; a captured payment cannot be captured again.",
        "Remove the repeated capture event and replay the corrected sequence.",
    ),
    "early_capture": (
        ["capture", "authorize", "refund"],
        ["authorize", "capture", "refund"],
        "A payment must be authorized before capture.",
        "Restore the expected event order: authorize, capture, then refund.",
    ),
    "duplicate_refund": (
        ["authorize", "capture", "refund", "refund"],
        ["authorize", "capture", "refund"],
        "A refund requires a captured payment; a refunded payment cannot be refunded again.",
        "Remove the repeated refund event and replay the corrected sequence.",
    ),
}


def build_simulation(events: list[Event]) -> PaymentSimulation:
    """Fixed synthetic inputs; reproducible identifiers, no shared simulation store."""
    key = ",".join(events)
    order = PaymentOrder(
        amount_minor=AMOUNT_MINOR, currency="INR",
        id=uuid5(NAMESPACE_URL, "fp-guided-order"), created_at=START,
    )
    payment = Payment(
        order_id=order.id, amount_minor=AMOUNT_MINOR, currency="INR",
        id=uuid5(NAMESPACE_URL, "fp-guided-payment"), created_at=START,
    )
    return PaymentSimulation(
        id=uuid5(NAMESPACE_URL, f"fp-guided-{key}"),
        seed=SEED, initial_order=order, initial_payment=payment,
        events=tuple(
            SimulationEvent(
                id=uuid5(NAMESPACE_URL, f"fp-guided-{key}-{i}"),
                sequence=i, event=PaymentEvent(event),
                occurred_at=START + timedelta(seconds=i),
            )
            for i, event in enumerate(events)
        ),
    )


def prefix(simulation: PaymentSimulation, count: int) -> PaymentSimulation:
    return PaymentSimulation(
        seed=simulation.seed, initial_payment=simulation.initial_payment,
        initial_order=simulation.initial_order, events=simulation.events[:count],
        id=simulation.id,
    )


def trace(simulation: PaymentSimulation) -> TraceResult:
    """Replay bounded prefixes with the real runner; halt at the first failure."""
    steps: list[TraceStep] = []
    state = simulation.initial_payment.state.value
    order_state = simulation.initial_order.state.value
    violations: list[str] = []
    for i, event in enumerate(simulation.events):
        if violations:
            steps.append(TraceStep(
                event=event.event.value, before=state, after=state, status="skipped",
                reason="Execution halted at the first invalid transition.",
            ))
            continue
        try:
            result = PaymentSimulationRunner.run(prefix(simulation, i + 1))
        except (InvalidPaymentTransition, InvalidOrderTransition) as exc:
            violations.append(RULE)
            steps.append(TraceStep(
                event=event.event.value, before=state, after=state,
                status="blocked", reason=str(exc),
            ))
            continue
        next_state = result.final_payment.state.value
        steps.append(TraceStep(
            event=event.event.value, before=state, after=next_state, status="applied",
        ))
        state = next_state
        order_state = result.final_order.state.value
    return TraceResult(
        simulation_id=str(simulation.id), seed=simulation.seed,
        amount_minor=AMOUNT_MINOR, currency="INR", final_state=state,
        final_order_state=order_state, steps=steps, violations=violations,
    )


def fails(simulation: PaymentSimulation) -> bool:
    try:
        PaymentSimulationRunner.run(simulation)
    except (InvalidPaymentTransition, InvalidOrderTransition):
        return True
    return False


@router.post("/trace", response_model=TraceResult)
def replay(request: TraceRequest) -> TraceResult:
    return trace(build_simulation(request.events))


@router.post("/run", response_model=GuidedResult)
def run_guided(request: ScenarioRequest) -> GuidedResult:
    original_events, repaired_events, rule, repair = SCENARIOS[request.scenario]
    original = build_simulation(original_events)
    corrected = build_simulation(repaired_events)
    before = trace(original)
    after = trace(corrected)
    witness = CounterexampleShrinker.shrink(original, fails)
    before_snapshot = VerificationSnapshot(
        contract_version="state-machine-v1", system_version="guided-original",
        simulation_id=original.id,
        baseline={"payment_state": before.final_state, "order_state": before.final_order_state},
        violations=tuple(before.violations), reproducibility_metadata={"seed": SEED},
    )
    after_snapshot = VerificationSnapshot(
        contract_version="state-machine-v1", system_version="guided-corrected",
        simulation_id=corrected.id,
        baseline={"payment_state": after.final_state, "order_state": after.final_order_state},
        violations=tuple(after.violations), reproducibility_metadata={"seed": SEED},
    )
    comparison = VerificationComparisonService.compare(before_snapshot, after_snapshot)
    result = VerificationService.verify(comparison)
    return GuidedResult(
        scenario=request.scenario, rule=rule, repair=repair, before=before, after=after,
        witness=[event.event.value for event in witness.events],
        original_event_count=len(original.events), minimized_event_count=len(witness.events),
        verification_id=str(result.verification_id),
        regression_checks_passed=result.passed, regression_detected=result.regression_detected,
        resolved_violations=list(comparison.resolved_violations),
        introduced_violations=list(comparison.introduced_violations),
        repaired=bool(before.violations) and not after.violations and result.passed
        and after.final_state == "refunded",
    )
