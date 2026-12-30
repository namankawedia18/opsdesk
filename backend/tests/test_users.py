
import pytest

from main import app
from security import get_current_firebase_user, require_admin


@pytest.fixture
def admin_user(db):
    from models import User

    user = User(
        firebase_uid="admin-firebase-uid",
        full_name="Test Admin",
        email="admin@example.com",
        role="ADMIN",
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@pytest.fixture
def admin_client(client, admin_user):
    app.dependency_overrides[require_admin] = lambda: admin_user
    yield client


def test_create_user(client):
    app.dependency_overrides[get_current_firebase_user] = lambda: {
        "uid": "firebase-user-101",
        "email": "john@example.com",
        "name": "John Doe"
    }

    response = client.post("/users/me")

    assert response.status_code == 200
    assert response.json()["email"] == "john@example.com"
    assert response.json()["role"] == "EMPLOYEE"


def test_get_user_by_id(admin_client, test_user):
    response = admin_client.get(f"/users/{test_user.id}")

    assert response.status_code == 200
    assert response.json()["id"] == test_user.id


def test_get_user_by_email(admin_client, test_user):
    response = admin_client.get(
        f"/users/by-email/{test_user.email}"
    )

    assert response.status_code == 200
    assert response.json()["email"] == test_user.email


def test_update_user_role(admin_client, test_user):
    response = admin_client.patch(
        f"/users/{test_user.id}/role",
        json={"role": "IT_AGENT"}
    )

    assert response.status_code == 200
    assert response.json()["role"] == "IT_AGENT"


def test_deactivate_user(admin_client, test_user):
    response = admin_client.patch(
        f"/users/{test_user.id}/deactivate"
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_duplicate_email(client, test_user):
    app.dependency_overrides[get_current_firebase_user] = lambda: {
        "uid": "different-firebase-uid",
        "email": test_user.email,
        "name": "Another User"
    }

    response = client.post("/users/me")

    assert response.status_code == 409


def test_duplicate_firebase_uid(client, test_user):
    app.dependency_overrides[get_current_firebase_user] = lambda: {
        "uid": test_user.firebase_uid,
        "email": test_user.email,
        "name": "Another User"
    }

    response = client.post("/users/me")

    assert response.status_code == 200
    assert response.json()["id"] == test_user.id


def test_get_nonexistent_user(admin_client):
    response = admin_client.get("/users/9999")

    assert response.status_code == 404


def test_get_nonexistent_user_by_email(admin_client):
    response = admin_client.get(
        "/users/by-email/missing@example.com"
    )

    assert response.status_code == 404


def test_list_active_it_agents(admin_client, db, test_user, agent_user):
    from models import User

    inactive_agent = User(
        firebase_uid="inactive-agent-uid",
        full_name="Inactive Agent",
        email="inactive.agent@example.com",
        role="IT_AGENT",
        is_active=False
    )
    db.add(inactive_agent)
    db.commit()

    response = admin_client.get("/users/?role=IT_AGENT&is_active=true")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["id"] == agent_user.id
    assert data[0]["role"] == "IT_AGENT"
    assert data[0]["is_active"] is True


def test_non_admin_cannot_list_users(client):
    response = client.get("/users/")

    assert response.status_code == 403


def test_activate_user(admin_client, test_user):
    deactivate_res = admin_client.patch(f"/users/{test_user.id}/deactivate")
    assert deactivate_res.status_code == 200
    assert deactivate_res.json()["is_active"] is False

    activate_res = admin_client.patch(f"/users/{test_user.id}/activate")
    assert activate_res.status_code == 200
    assert activate_res.json()["is_active"] is True


def test_admin_cannot_deactivate_self(admin_client, admin_user):
    response = admin_client.patch(f"/users/{admin_user.id}/deactivate")

    assert response.status_code == 400


def test_admin_cannot_change_own_role(admin_client, admin_user):
    response = admin_client.patch(
        f"/users/{admin_user.id}/role",
        json={"role": "EMPLOYEE"}
    )

    assert response.status_code == 400


def test_non_admin_cannot_mutate_user_role_or_status(client, test_user):
    role_res = client.patch(
        f"/users/{test_user.id}/role",
        json={"role": "ADMIN"}
    )
    deactivate_res = client.patch(f"/users/{test_user.id}/deactivate")
    activate_res = client.patch(f"/users/{test_user.id}/activate")

    assert role_res.status_code == 403
    assert deactivate_res.status_code == 403
    assert activate_res.status_code == 403
