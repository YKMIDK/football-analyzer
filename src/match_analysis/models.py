"""Modello dati ed eventi per Match Analysis Pro (R2).

Ogni affermazione analitica è classificata come FATTO, MISURA, INFERENZA
o RACCOMANDAZIONE e collegata a una fonte. I KPI dichiarano sempre
definizione, denominatore, fonte e N. L'area psicologica ammette solo
comportamenti osservabili, mai diagnosi.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


class EpistemicType(str, Enum):
    FATTO = "FATTO"
    MISURA = "MISURA"
    INFERENZA = "INFERENZA"
    RACCOMANDAZIONE = "RACCOMANDAZIONE"


class DataStatus(str, Enum):
    SIMULATO = "SIMULATO"
    NON_VALUTABILE = "NON VALUTABILE"
    VERIFICATO = "VERIFICATO"


class TeamSide(str, Enum):
    PROPRIA = "PROPRIA"
    AVVERSARIA = "AVVERSARIA"


class AnalysisArea(str, Enum):
    TATTICA = "TATTICA"
    TECNICA = "TECNICA"
    FISICA = "FISICA"
    PSICOLOGICA_OSSERVABILE = "PSICOLOGICA_OSSERVABILE"


@dataclass
class PlayerRef:
    player_id: str
    team: TeamSide
    jersey: int
    name: str
    role: str
    track_id: Optional[str] = None
    verified: bool = False


@dataclass
class EventTag:
    event_id: str
    phase: str
    label: str
    team: TeamSide
    start_sec: float
    end_sec: float
    epistemic_type: EpistemicType
    source: str
    status: DataStatus = DataStatus.SIMULATO
    player_id: Optional[str] = None
    zone: Optional[str] = None
    note: str = ""
    area: AnalysisArea = AnalysisArea.TATTICA


@dataclass
class KpiRecord:
    kpi_id: str
    name: str
    value: Optional[float]
    unit: str
    definition: str
    denominator: str
    source: str
    sample_size_n: int
    status: DataStatus
    team: TeamSide
    area: AnalysisArea
    notes: str = ""

    def formatted_value(self) -> str:
        if self.status == DataStatus.NON_VALUTABILE or self.value is None:
            return DataStatus.NON_VALUTABILE.value
        return f"{self.value:.1f}{self.unit}"


@dataclass
class Finding:
    finding_id: str
    title: str
    statement: str
    epistemic_type: EpistemicType
    source: str
    area: AnalysisArea
    team: TeamSide
    status: DataStatus = DataStatus.SIMULATO
    linked_event_ids: list[str] = field(default_factory=list)
