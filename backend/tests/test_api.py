import os
from datetime import date, timedelta

os.environ["DATABASE_URL"] = "sqlite:///./test_ritmoduo.db"

import pytest
from fastapi.testclient import TestClient

from app.core.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def test_full_duo_wellness_flow():
    # 1. Person 1 creates a session
    res = client.post(
        "/api/v1/sessions",
        json={"session_name": "Reto Verano", "member_name": "Ana"},
    )
    assert res.status_code == 201
    data = res.json()
    code = data["session"]["code"]
    ana_id = data["member"]["id"]
    assert code.startswith("DUO-")
    assert len(data["session"]["members"]) == 1

    # 2. Person 2 joins with invite code
    res = client.post(
        f"/api/v1/sessions/{code}/join",
        json={"member_name": "Carlos"},
    )
    assert res.status_code == 200
    carlos_id = res.json()["member"]["id"]
    assert len(res.json()["session"]["members"]) == 2

    # 3. Third person cannot join
    res = client.post(
        f"/api/v1/sessions/{code}/join",
        json={"member_name": "Luis"},
    )
    assert res.status_code == 409

    # 4. Create shared exercise goal & personal weight goal
    goal_res = client.post(
        f"/api/v1/sessions/{code}/goals",
        json={
            "category": "exercise",
            "title": "Entrenar 45 minutos",
            "target_value": 45,
            "unit": "min",
            "frequency": "daily",
        },
    )
    assert goal_res.status_code == 201
    goal_id = goal_res.json()["id"]

    # 5. Log exercise + weight across 2 days (verify auto weight_delta)
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    today = date.today().isoformat()

    w1 = client.post(
        f"/api/v1/sessions/{code}/logs",
        json={
            "member_id": ana_id,
            "log_date": yesterday,
            "category": "weight",
            "title": "Peso inicial",
            "value": 68.5,
            "unit": "kg",
        },
    )
    assert w1.status_code == 201
    assert w1.json()["weight_delta"] is None

    w2 = client.post(
        f"/api/v1/sessions/{code}/logs",
        json={
            "member_id": ana_id,
            "log_date": today,
            "category": "weight",
            "title": "Peso de hoy",
            "value": 68.1,
            "unit": "kg",
        },
    )
    assert w2.status_code == 201
    assert w2.json()["weight_delta"] == -0.4

    ex = client.post(
        f"/api/v1/sessions/{code}/logs",
        json={
            "member_id": carlos_id,
            "goal_id": goal_id,
            "log_date": today,
            "category": "exercise",
            "title": "Corrí 6 km en el parque",
            "value": 45,
            "unit": "min",
        },
    )
    assert ex.status_code == 201
    log_id = ex.json()["id"]

    # 6. Cheer partner's log
    cheer = client.post(f"/api/v1/sessions/{code}/logs/{log_id}/cheer")
    assert cheer.status_code == 200
    assert cheer.json()["cheers_count"] == 1

    # 7. Dashboard summary
    summary = client.get(f"/api/v1/sessions/{code}/summary")
    assert summary.status_code == 200
    sdata = summary.json()
    assert sdata["active_goals_count"] == 1
    ana_summary = next(
        m for m in sdata["members_summary"] if m["member"]["id"] == ana_id
    )
    assert ana_summary["streak_days"] == 2
    assert ana_summary["latest_weight"] == 68.1
    assert ana_summary["weight_change_total"] == -0.4


def test_weekly_routines_and_partner_alerts():
    # Create session with Ana & Carlos
    s = client.post(
        "/api/v1/sessions",
        json={"session_name": "Rutinas Duo", "member_name": "Ana"},
    ).json()
    code = s["session"]["code"]
    ana_id = s["member"]["id"]
    carlos_id = client.post(
        f"/api/v1/sessions/{code}/join", json={"member_name": "Carlos"}
    ).json()["member"]["id"]

    today_wd = date.today().weekday()

    # Create a shared exercise routine scheduled for today
    r = client.post(
        f"/api/v1/sessions/{code}/routines",
        json={
            "category": "exercise",
            "title": "Entrenamiento de fuerza",
            "days_of_week": [today_wd],
            "target_value": 45,
            "unit": "min",
        },
    )
    assert r.status_code == 201
    routine_id = r.json()["id"]

    # Carlos should receive an alert that Ana hasn't logged today's routine
    alerts_for_carlos = client.get(
        f"/api/v1/sessions/{code}/alerts", params={"for_member_id": carlos_id}
    ).json()
    assert len(alerts_for_carlos) == 1
    assert alerts_for_carlos[0]["missing_member_id"] == ana_id
    assert alerts_for_carlos[0]["routine_id"] == routine_id

    # Ana logs the routine -> Carlos's alert clears immediately
    log_res = client.post(
        f"/api/v1/sessions/{code}/logs",
        json={
            "member_id": ana_id,
            "routine_id": routine_id,
            "category": "exercise",
            "title": "Entrenamiento de fuerza",
            "value": 45,
            "unit": "min",
        },
    )
    assert log_res.status_code == 201
    assert log_res.json()["routine_id"] == routine_id

    alerts_for_carlos_after = client.get(
        f"/api/v1/sessions/{code}/alerts", params={"for_member_id": carlos_id}
    ).json()
    assert len(alerts_for_carlos_after) == 0

    # Ana still receives an alert that Carlos hasn't logged yet
    alerts_for_ana = client.get(
        f"/api/v1/sessions/{code}/alerts", params={"for_member_id": ana_id}
    ).json()
    assert len(alerts_for_ana) == 1
    assert alerts_for_ana[0]["missing_member_id"] == carlos_id


def test_session_date_range_and_duo_comparison():
    start = (date.today() - timedelta(days=5)).isoformat()
    end = (date.today() + timedelta(days=24)).isoformat()

    s = client.post(
        "/api/v1/sessions",
        json={
            "session_name": "Reto 30 Dias",
            "member_name": "Ana",
            "start_date": start,
            "end_date": end,
        },
    ).json()
    code = s["session"]["code"]
    ana_id = s["member"]["id"]
    carlos_id = client.post(
        f"/api/v1/sessions/{code}/join", json={"member_name": "Carlos"}
    ).json()["member"]["id"]

    # Ana logs on 2 days inside range, Carlos logs on 1 day
    d1 = (date.today() - timedelta(days=2)).isoformat()
    d2 = date.today().isoformat()
    client.post(
        f"/api/v1/sessions/{code}/logs",
        json={"member_id": ana_id, "log_date": d1, "category": "exercise", "title": "Cardio"},
    )
    client.post(
        f"/api/v1/sessions/{code}/logs",
        json={"member_id": ana_id, "log_date": d2, "category": "nutrition", "title": "Almuerzo sano"},
    )
    client.post(
        f"/api/v1/sessions/{code}/logs",
        json={"member_id": carlos_id, "log_date": d2, "category": "exercise", "title": "Pesas"},
    )

    summary = client.get(f"/api/v1/sessions/{code}/summary").json()
    comp = summary["comparison"]
    assert comp["has_custom_dates"] is True
    assert comp["total_days"] == 30
    assert comp["leader_member_id"] == ana_id
    assert comp["leader_name"] == "Ana"
    assert comp["is_tie"] is False
    assert "Ana va adelante" in comp["headline"]

    # Update end date via PATCH
    new_end = (date.today() + timedelta(days=10)).isoformat()
    patch_res = client.patch(
        f"/api/v1/sessions/{code}", json={"end_date": new_end}
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["end_date"] == new_end


