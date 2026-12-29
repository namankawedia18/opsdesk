
def test_create_incident(client, test_user):
    response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Laptop not starting",
            "description": "My laptop does not boot.",
            "priority": "HIGH"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["title"] == "Laptop not starting"
    assert data["description"] == "My laptop does not boot."
    assert data["priority"] == "HIGH"
    assert data["status"] == "OPEN"
    assert data["created_by"] == test_user.id


def test_get_incident(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Internet not working",
            "description": "Office internet is down.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.get(f"/incidents/{incident_id}")

    assert response.status_code == 200
    assert response.json()["id"] == incident_id
    assert response.json()["title"] == "Internet not working"


def test_get_nonexistent_incident(client):
    response = client.get("/incidents/99999")

    assert response.status_code == 404


def test_update_incident(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Old title",
            "description": "Old description",
            "priority": "LOW"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.put(
        f"/incidents/{incident_id}",
        json={
            "title": "Updated title",
            "description": "Updated description",
            "priority": "HIGH"
        }
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated title"
    assert response.json()["priority"] == "HIGH"



def test_patch_incident(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Printer issue",
            "description": "Printer is offline.",
            "priority": "LOW"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}",
        json={"priority": "CRITICAL"}
    )

    assert response.status_code == 200
    assert response.json()["priority"] == "CRITICAL"
    assert response.json()["title"] == "Printer issue"


def test_delete_incident(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Keyboard issue",
            "description": "Keyboard is not responding.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.delete(f"/incidents/{incident_id}")

    assert response.status_code == 200

    get_response = client.get(f"/incidents/{incident_id}")

    assert get_response.status_code == 404


def test_get_incidents_pagination(client, test_user):
    for i in range(3):
        client.post(
            "/incidents/",
            params={"created_by": test_user.id},
            json={
                "title": f"Test incident {i}",
                "description": "Testing pagination.",
                "priority": "MEDIUM"
            }
        )

    response = client.get("/incidents/?page=1&limit=2")

    assert response.status_code == 200

    data = response.json()

    assert len(data["items"]) == 2
    assert data["total"] == 3
    assert data["page"] == 1
    assert data["limit"] == 2
    assert data["total_pages"] == 2
