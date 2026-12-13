"""Stub Python facts bridge for Part 4.1 test-first commit."""

from __future__ import annotations


def normalize_bridge_facts(raw: dict, caller_turns: list[dict]) -> tuple[dict, list[str]]:
    raise NotImplementedError("normalize_bridge_facts not implemented yet")


def build_scenario_events(scenario: str, run_id: str = "demo1", input_path: str | None = None) -> list[dict]:
    raise NotImplementedError("build_scenario_events not implemented yet")


def main(argv: list[str] | None = None) -> int:
    raise NotImplementedError("produce.main not implemented yet")


if __name__ == "__main__":
    raise SystemExit(main())
