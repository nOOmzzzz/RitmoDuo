import os
from datetime import date, timedelta

os.environ["DATABASE_URL"] = "sqlite:///./test_ritmoduo.db"

import pytest
from fastapi.testclient import TestClient

from app.core.database import Base, engine
from app.core.security import create_user_token
from app.main import app


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_full_duo_wellness_flow_and_jwt_security():
    # 1. Person 1 creates a session with PIN
    res = client.post(
        "/api/v1/sessions",
        json={"session_name": "Reto Verano", "member_name": "Ana", "pin": "1234"},
    )
    assert res.status_code == 201
    data = res.json()
    code = data["session"]["code"]
    ana_id = data["member"]["id"]
    token = data["access_token"]
    assert code.startswith("DUO-")
    assert len(data["session"]["members"]) == 1
    assert token

    # 2. Protected routes reject unauthenticated calls with 401
    assert client.get(f"/api/v1/sessions/{code}/summary").status_code == 401
    assert client.get(f"/api/v1/sessions/{code}/goals").status_code == 401

    # 3. Wrong PIN is rejected with 401
    bad_pin = client.post(
        f"/api/v1/sessions/{code}/join",
        json={"member_name": "Carlos", "pin": "9999"},
    )
    assert bad_pin.status_code == 401

    # 4. Person 2 joins with invite code + correct PIN
    res = client.post(
        f"/api/v1/sessions/{code}/join",
        json={"member_name": "Carlos", "pin": "1234"},
    )
    assert res.status_code == 200
    carlos_id = res.json()["member"]["id"]
    assert len(res.json()["session"]["members"]) == 2

    # 5. Third person cannot join
    res = client.post(
        f"/api/v1/sessions/{code}/join",
        json={"member_name": "Luis", "pin": "1234"},
    )
    assert res.status_code == 409

    headers = auth_headers(token)

    # 6. Create shared exercise goal
    goal_res = client.post(
        f"/api/v1/sessions/{code}/goals",
        headers=headers,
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

    # 7. Log exercise + weight across 2 days (verify auto weight_delta)
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    today = date.today().isoformat()

    w1 = client.post(
        f"/api/v1/sessions/{code}/logs",
        headers=headers,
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
        headers=headers,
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
        headers=headers,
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

    # 8. Cheer partner's log
    cheer = client.post(
        f"/api/v1/sessions/{code}/logs/{log_id}/cheer", headers=headers
    )
    assert cheer.status_code == 200
    assert cheer.json()["cheers_count"] == 1

    # 9. Dashboard summary
    summary = client.get(f"/api/v1/sessions/{code}/summary", headers=headers)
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
    s = client.post(
        "/api/v1/sessions",
        json={"session_name": "Rutinas Duo", "member_name": "Ana", "pin": "4321"},
    ).json()
    code = s["session"]["code"]
    ana_id = s["member"]["id"]
    headers = auth_headers(s["access_token"])

    carlos_id = client.post(
        f"/api/v1/sessions/{code}/members",
        headers=headers,
        json={"member_name": "Carlos"},
    ).json()["member"]["id"]

    today_wd = date.today().weekday()

    r = client.post(
        f"/api/v1/sessions/{code}/routines",
        headers=headers,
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

    alerts_for_carlos = client.get(
        f"/api/v1/sessions/{code}/alerts",
        headers=headers,
        params={"for_member_id": carlos_id},
    ).json()
    assert len(alerts_for_carlos) == 1
    assert alerts_for_carlos[0]["missing_member_id"] == ana_id

    client.post(
        f"/api/v1/sessions/{code}/logs",
        headers=headers,
        json={
            "member_id": ana_id,
            "routine_id": routine_id,
            "category": "exercise",
            "title": "Entrenamiento de fuerza",
            "value": 45,
            "unit": "min",
        },
    )

    alerts_for_carlos_after = client.get(
        f"/api/v1/sessions/{code}/alerts",
        headers=headers,
        params={"for_member_id": carlos_id},
    ).json()
    assert len(alerts_for_carlos_after) == 0


def test_session_date_range_and_cross_session_token_blocked():
    start = (date.today() - timedelta(days=5)).isoformat()
    end = (date.today() + timedelta(days=24)).isoformat()

    s1 = client.post(
        "/api/v1/sessions",
        json={
            "session_name": "Reto 30 Dias",
            "member_name": "Ana",
            "pin": "5555",
            "start_date": start,
            "end_date": end,
        },
    ).json()
    code1 = s1["session"]["code"]
    headers1 = auth_headers(s1["access_token"])

    s2 = client.post(
        "/api/v1/sessions",
        json={"session_name": "Otro Espacio", "member_name": "Beto", "pin": "6666"},
    ).json()
    code2 = s2["session"]["code"]

    # Token from session 1 cannot access session 2 (403 Forbidden)
    forbidden = client.get(f"/api/v1/sessions/{code2}/summary", headers=headers1)
    assert forbidden.status_code == 403

    new_end = (date.today() + timedelta(days=10)).isoformat()
    patch_res = client.patch(
        f"/api/v1/sessions/{code1}",
        headers=headers1,
        json={"end_date": new_end},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["end_date"] == new_end


def test_better_auth_workspace_and_legacy_fallback():
    # 1. Create a legacy session (pre-Better Auth, members have auth_user_id = None)
    legacy = client.post(
        "/api/v1/sessions",
        json={"session_name": "Espacio Antiguo", "member_name": "Ana", "pin": "2468"},
    ).json()
    legacy_code = legacy["session"]["code"]
    ana_member_id = legacy["member"]["id"]
    legacy_headers = auth_headers(legacy["access_token"])

    carlos_member_id = client.post(
        f"/api/v1/sessions/{legacy_code}/members",
        headers=legacy_headers,
        json={"member_name": "Carlos"},
    ).json()["member"]["id"]

    # Log historical activity on the legacy session
    client.post(
        f"/api/v1/sessions/{legacy_code}/logs",
        headers=legacy_headers,
        json={"member_id": ana_member_id, "category": "weight", "title": "Peso historico", "value": 64.0, "unit": "kg"},
    )

    # 2. Ana signs in with Better Auth (user_ana_1) -> initially unlinked
    ana_ba_headers = auth_headers(create_user_token("ba_user_ana", "ana@test.com", "Ana"))
    ws = client.get("/api/v1/me/workspace", headers=ana_ba_headers).json()
    assert ws["linked"] is False

    # 3. Ana previews legacy space with code + PIN and claims her profile
    preview = client.post(
        "/api/v1/me/workspace/legacy-preview",
        headers=ana_ba_headers,
        json={"code": legacy_code, "pin": "2468"},
    )
    assert preview.status_code == 200
    assert len(preview.json()["unclaimed_members"]) == 2

    claim_ana = client.post(
        "/api/v1/me/workspace/legacy-claim",
        headers=ana_ba_headers,
        json={"code": legacy_code, "pin": "2468", "member_id": ana_member_id},
    )
    assert claim_ana.status_code == 200
    assert claim_ana.json()["linked"] is True
    assert claim_ana.json()["member"]["id"] == ana_member_id

    # Ana's historical logs are preserved!
    logs = client.get(f"/api/v1/sessions/{legacy_code}/logs", headers=ana_ba_headers).json()
    assert len(logs) == 1
    assert logs[0]["title"] == "Peso historico"

    # Ana cannot impersonate Carlos when posting logs
    impersonate = client.post(
        f"/api/v1/sessions/{legacy_code}/logs",
        headers=ana_ba_headers,
        json={"member_id": carlos_member_id, "category": "exercise", "title": "Fake"},
    )
    assert impersonate.status_code == 403

    # 4. Carlos claims the 2nd profile -> space becomes 100% sealed against outsiders!
    carlos_ba_headers = auth_headers(create_user_token("ba_user_carlos", "carlos@test.com", "Carlos"))
    claim_carlos = client.post(
        "/api/v1/me/workspace/legacy-claim",
        headers=carlos_ba_headers,
        json={"code": legacy_code, "pin": "2468", "member_id": carlos_member_id},
    )
    assert claim_carlos.status_code == 200

    outsider_headers = auth_headers(create_user_token("ba_outsider", "x@test.com", "Intruso"))
    sealed = client.post(
        "/api/v1/me/workspace/legacy-preview",
        headers=outsider_headers,
        json={"code": legacy_code, "pin": "2468"},
    )
    assert sealed.status_code == 409
    assert client.get(f"/api/v1/sessions/{legacy_code}/summary", headers=outsider_headers).status_code == 403

