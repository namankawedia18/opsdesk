
def test_create_user(client):
    response = client.post(
        "/users/",
        json={
            "firebase_uid": "firebase-user-101",
            "full_name": "John Doe",
            "email": "john@example.com",
            "role": "EMPLOYEE"
        }
    )

    assert response.status_code == 201
    assert response.json()["email"] == "john@example.com"
    assert response.json()["role"] == "EMPLOYEE"


def test_get_user_by_id(client, test_user):
    response = client.get(f"/users/{test_user.id}")

    assert response.status_code == 200
    assert response.json()["id"] == test_user.id


def test_get_user_by_email(client, test_user):
    response = client.get(
        f"/users/by-email/{test_user.email}"
    )

    assert response.status_code == 200
    assert response.json()["email"] == test_user.email


def test_update_user_role(client, test_user):
    response = client.patch(
        f"/users/{test_user.id}/role",
        json={"role": "IT_AGENT"}
    )

    assert response.status_code == 200
    assert response.json()["role"] == "IT_AGENT"


def test_deactivate_user(client, test_user):
    response = client.patch(
        f"/users/{test_user.id}/deactivate"
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_duplicate_email(client, test_user):
    response = client.post(
        "/users/",
        json={
            "firebase_uid": "different-firebase-uid",
            "full_name": "Another User",
            "email": test_user.email,
            "role": "EMPLOYEE"
        }
    )

    assert response.status_code == 409


def test_duplicate_firebase_uid(client, test_user):
    response = client.post(
        "/users/",
        json={
            "firebase_uid": test_user.firebase_uid,
            "full_name": "Another User",
            "email": "another@example.com",
            "role": "EMPLOYEE"
        }
    )

    assert response.status_code == 409


def test_get_nonexistent_user(client):
    response = client.get("/users/9999")

    assert response.status_code == 404


def test_get_nonexistent_user_by_email(client):
    response = client.get("/users/by-email/missing@example.com")

    assert response.status_code == 404
