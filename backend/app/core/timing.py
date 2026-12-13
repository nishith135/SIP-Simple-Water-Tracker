from contextvars import ContextVar
from dataclasses import dataclass
from time import perf_counter
from typing import Any

from sqlalchemy import Engine, event


@dataclass
class DatabaseTiming:
    seconds: float = 0
    statements: int = 0


database_timing: ContextVar[DatabaseTiming | None] = ContextVar("database_timing", default=None)


def track_database(engine: Engine) -> Engine:
    @event.listens_for(engine, "before_cursor_execute")
    def before(*args: Any) -> None:
        context = args[4]
        if database_timing.get() is not None:
            context._sip_query_started = perf_counter()

    @event.listens_for(engine, "after_cursor_execute")
    def after(*args: object) -> None:
        timing = database_timing.get()
        started = getattr(args[4], "_sip_query_started", None)
        if timing is not None and started is not None:
            timing.seconds += perf_counter() - started
            timing.statements += 1

    return engine
