from match_analysis.models import (
    AnalysisArea,
    DataStatus,
    EpistemicType,
    EventTag,
    KpiRecord,
    TeamSide,
)


def test_kpi_non_valutabile_formatting() -> None:
    kpi = KpiRecord(
        kpi_id="kpi-x",
        name="Distanza coperta ad alta intensità",
        value=None,
        unit="m",
        definition="Metri percorsi sopra 21 km/h",
        denominator="90 min effettivi",
        source="Video non calibrato",
        sample_size_n=0,
        status=DataStatus.NON_VALUTABILE,
        team=TeamSide.PROPRIA,
        area=AnalysisArea.FISICA,
    )
    assert kpi.formatted_value() == "NON VALUTABILE"


def test_event_tag_defaults_to_simulato() -> None:
    event = EventTag(
        event_id="ev-1",
        phase="Costruzione",
        label="Uscita dal basso su lato destro",
        team=TeamSide.PROPRIA,
        start_sec=2.0,
        end_sec=8.5,
        epistemic_type=EpistemicType.FATTO,
        source="Clip demo 00:02-00:08",
    )
    assert event.status == DataStatus.SIMULATO
