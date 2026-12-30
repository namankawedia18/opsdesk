from fastapi.testclient import TestClient
from firebase_admin.exceptions import FirebaseError

from database import get_db
from main import app
from models import Incident as IncidentModel, User
from security import get_current_firebase_user


def test_unauthenticated_requests_rejected(db):
    def override_get_db():
        yield db

    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as raw_client:
            for method, path in (
                ("GET", "/incidents/"),
                ("GET", "/incidents/stats"),
                ("POST", "/users/me"),
                ("GET", "/users/"),
            ):
                response = raw_client.request(method, path)
                assert response.status_code in (401, 403)
    finally:
        app.dependency_overrides.clear()


def test_invalid_or_revoked_firebase_token_returns_401(db, monkeypatch):
    def override_get_db():
        yield db

    def mock_verify_id_token(_token, check_revoked=True):
        assert check_revoked is True
        raise ValueError("Invalid or revoked token")

    monkeypatch.setattr("security.firebase_auth.verify_id_token", mock_verify_id_token)
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as raw_client:
            response = raw_client.get(
                "/incidents/",
                headers={"Authorization": "Bearer tampered-or-revoked-token"},
            )
            assert response.status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_firebase_error_returns_401(db, monkeypatch):
    def override_get_db():
        yield db

    def mock_verify_id_token(_token, check_revoked=True):
        raise FirebaseError(code="auth/id-token-revoked", message="Revoked")

    monkeypatch.setattr("security.firebase_auth.verify_id_token", mock_verify_id_token)
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as raw_client:
            response = raw_client.post(
                "/users/me",
                headers={"Authorization": "Bearer expired-token"},
            )
            assert response.status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_inactive_user_blocked_from_protected_endpoints(db):
    inactive_user = User(
        firebase_uid="inactive-security-uid",
        full_name="Inactive Security User",
        email="inactive.sec@example.com",
        role="ADMIN",
        is_active=False,
    )
    db.add(inactive_user)
    db.commit()
    db.refresh(inactive_user)

    def override_get_db():
        yield db

    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_firebase_user] = lambda: {
        "uid": inactive_user.firebase_uid,
        "email": inactive_user.email,
        "name": inactive_user.full_name,
    }

    try:
        with TestClient(app) as raw_client:
            assert raw_client.post("/users/me").status_code == 403
            assert raw_client.get("/incidents/").status_code == 403
            assert raw_client.get("/incidents/stats").status_code == 403
            assert (
                raw_client.post(
                    "/incidents/",
                    json={"title": "Test", "description": "Test", "priority": "LOW"},
                ).status_code
                == 403
            )
    finally:
        app.dependency_overrides.clear()


def test_post_users_me_cannot_escalate_role(client):
    app.dependency_overrides[get_current_firebase_user] = lambda: {
        "uid": "escalation-attempt-uid",
        "email": "escalate@example.com",
        "name": "Escalation Tester",
    }

    response = client.post("/users/me", json={"role": "ADMIN"})

    assert response.status_code == 200
    assert response.json()["role"] == "EMPLOYEE"


def test_employee_cannot_self_escalate_role(client, test_user):
    response = client.patch(
        f"/users/{test_user.id}/role",
        json={"role": "ADMIN"},
    )

    assert response.status_code == 403


def test_agent_cannot_modify_other_agents_incident(
    agent_client, agent_user, test_user, db
):
    other_agent = User(
        firebase_uid="sec-other-agent-uid",
        full_name="Other Security Agent",
        email="other.sec.agent@example.com",
        role="IT_AGENT",
        is_active=True,
    )
    db.add(other_agent)
    db.commit()
    db.refresh(other_agent)

    incident = IncidentModel(
        title="Assigned to other agent",
        description="Restricted to other agent.",
        priority="HIGH",
        created_by=test_user.id,
        assigned_to=other_agent.id,
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    # IT_AGENT can view all incidents
    assert agent_client.get(f"/incidents/{incident.id}").status_code == 200

    # IT_AGENT cannot update, change status, or access comments on another agent's incident
    assert (
        agent_client.put(
            f"/incidents/{incident.id}",
            json={"title": "Hijack", "description": "Hijack", "priority": "LOW"},
        ).status_code
        == 403
    )
    assert (
        agent_client.patch(
            f"/incidents/{incident.id}/status",
            json={"status": "IN_PROGRESS"},
        ).status_code
        == 403
    )
    assert agent_client.get(f"/incidents/{incident.id}/comments").status_code == 403
    assert (
        agent_client.post(
            f"/incidents/{incident.id}/comments",
            json={"content": "Unauthorized comment"},
        ).status_code
        == 403
    )


def test_incident_input_validation_rejects_blank_and_oversized_fields(client):
    blank_title = client.post(
        "/incidents/",
        json={"title": "   ", "description": "Valid desc", "priority": "MEDIUM"},
    )
    blank_desc = client.post(
        "/incidents/",
        json={"title": "Valid title", "description": "\n\t ", "priority": "MEDIUM"},
    )
    oversized_title = client.post(
        "/incidents/",
        json={"title": "A" * 256, "description": "Valid desc", "priority": "MEDIUM"},
    )

    assert blank_title.status_code == 422
    assert blank_desc.status_code == 422
    assert oversized_title.status_code == 422

    created = client.post(
        "/incidents/",
        json={"title": "  Valid title  ", "description": "  Valid desc  "},
    )
    assert created.status_code == 201
    incident_id = created.json()["id"]
    assert created.json()["title"] == "Valid title"
    assert created.json()["description"] == "Valid desc"

    blank_patch = client.patch(
        f"/incidents/{incident_id}",
        json={"title": "   "},
    )
    assert blank_patch.status_code == 422


def test_search_escapes_sql_wildcards(client):
    client.post(
        "/incidents/",
        json={"title": "CPU at 100% usage", "description": "Spike observed"},
    )
    client.post(
        "/incidents/",
        json={"title": "Normal ticket", "description": "Everything fine"},
    )

    res = client.get("/incidents/?search=%")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) == 1
    assert items[0]["title"] == "CPU at 100% usage"
