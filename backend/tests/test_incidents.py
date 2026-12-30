
from models import Incident as IncidentModel, User
from security import get_current_user


def test_create_incident(client, test_user):
    response = client.post(
        "/incidents/",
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


def test_get_incident(client):
    create_response = client.post(
        "/incidents/",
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


def test_update_incident(client):
    create_response = client.post(
        "/incidents/",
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


def test_patch_incident(client):
    create_response = client.post(
        "/incidents/",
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


def test_delete_incident(client, db):
    admin = User(
        firebase_uid="test-admin-uid",
        full_name="Test Admin",
        email="admin@example.com",
        role="ADMIN",
        is_active=True
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    create_response = client.post(
        "/incidents/",
        json={
            "title": "Keyboard issue",
            "description": "Keyboard is not responding.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    client.app.dependency_overrides[get_current_user] = lambda: admin

    response = client.delete(f"/incidents/{incident_id}")

    assert response.status_code == 200


def test_get_incidents_pagination(client):
    for i in range(3):
        client.post(
            "/incidents/",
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


# AUTHORIZATION TESTS

def test_employee_cannot_view_another_employees_incident(
    client, db, test_user
):
    other_employee = User(
        firebase_uid="other-employee-uid",
        full_name="Other Employee",
        email="other@example.com",
        role="EMPLOYEE",
        is_active=True
    )

    db.add(other_employee)
    db.commit()
    db.refresh(other_employee)

    other_incident = IncidentModel(
        title="Private incident",
        description="This belongs to another employee.",
        priority="HIGH",
        created_by=other_employee.id
    )

    db.add(other_incident)
    db.commit()
    db.refresh(other_incident)

    response = client.get(f"/incidents/{other_incident.id}")

    assert response.status_code == 403


def test_employee_cannot_update_another_employees_incident(
    client, db
):
    other_employee = User(
        firebase_uid="another-employee-uid",
        full_name="Another Employee",
        email="another@example.com",
        role="EMPLOYEE",
        is_active=True
    )

    db.add(other_employee)
    db.commit()
    db.refresh(other_employee)

    incident = IncidentModel(
        title="Private incident",
        description="Another employee's incident.",
        priority="HIGH",
        created_by=other_employee.id
    )

    db.add(incident)
    db.commit()
    db.refresh(incident)

    response = client.put(
        f"/incidents/{incident.id}",
        json={
            "title": "Unauthorized update",
            "description": "Trying to change another user's incident.",
            "priority": "LOW"
        }
    )

    assert response.status_code == 403


def test_employee_cannot_change_incident_status(client):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Network issue",
            "description": "Internet is unavailable.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}/status",
        json={"status": "IN_PROGRESS"}
    )

    assert response.status_code == 403


def test_unassigned_agent_cannot_update_incident(
    agent_client, test_user, db
):
    incident = IncidentModel(
        title="Unassigned issue",
        description="This incident is not assigned to the agent.",
        priority="HIGH",
        created_by=test_user.id
    )

    db.add(incident)
    db.commit()
    db.refresh(incident)

    response = agent_client.put(
        f"/incidents/{incident.id}",
        json={
            "title": "Unauthorized update",
            "description": "Agent is not assigned.",
            "priority": "LOW"
        }
    )

    assert response.status_code == 403


def test_incident_stats_empty_returns_zeroes(client):
    response = client.get("/incidents/stats")

    assert response.status_code == 200
    assert response.json() == {
        "total": 0,
        "open": 0,
        "in_progress": 0,
        "resolved": 0,
        "critical": 0
    }


def test_employee_stats_only_include_own_incidents(client, test_user, db):
    other_employee = User(
        firebase_uid="stats-other-employee-uid",
        full_name="Stats Other Employee",
        email="stats.other@example.com",
        role="EMPLOYEE",
        is_active=True
    )
    db.add(other_employee)
    db.commit()
    db.refresh(other_employee)

    incidents = [
        IncidentModel(
            title="Emp Open Critical",
            description="Own incident 1",
            status="OPEN",
            priority="CRITICAL",
            created_by=test_user.id
        ),
        IncidentModel(
            title="Emp In Progress",
            description="Own incident 2",
            status="IN_PROGRESS",
            priority="HIGH",
            created_by=test_user.id
        ),
        IncidentModel(
            title="Emp Resolved",
            description="Own incident 3",
            status="RESOLVED",
            priority="LOW",
            created_by=test_user.id
        ),
        IncidentModel(
            title="Other Open Critical",
            description="Someone else's incident",
            status="OPEN",
            priority="CRITICAL",
            created_by=other_employee.id
        ),
    ]
    db.add_all(incidents)
    db.commit()

    response = client.get("/incidents/stats")

    assert response.status_code == 200
    assert response.json() == {
        "total": 3,
        "open": 1,
        "in_progress": 1,
        "resolved": 1,
        "critical": 1
    }


def test_agent_and_admin_stats_include_all_incidents(
    agent_client, admin_client, test_user, db
):
    other_employee = User(
        firebase_uid="stats-third-employee-uid",
        full_name="Stats Third Employee",
        email="stats.third@example.com",
        role="EMPLOYEE",
        is_active=True
    )
    db.add(other_employee)
    db.commit()
    db.refresh(other_employee)

    incidents = [
        IncidentModel(
            title="Inc 1",
            description="Desc 1",
            status="OPEN",
            priority="CRITICAL",
            created_by=test_user.id
        ),
        IncidentModel(
            title="Inc 2",
            description="Desc 2",
            status="OPEN",
            priority="MEDIUM",
            created_by=other_employee.id
        ),
        IncidentModel(
            title="Inc 3",
            description="Desc 3",
            status="IN_PROGRESS",
            priority="CRITICAL",
            created_by=other_employee.id
        ),
        IncidentModel(
            title="Inc 4",
            description="Desc 4",
            status="CLOSED",
            priority="LOW",
            created_by=test_user.id
        ),
    ]
    db.add_all(incidents)
    db.commit()

    expected = {
        "total": 4,
        "open": 2,
        "in_progress": 1,
        "resolved": 0,
        "critical": 2
    }

    agent_res = agent_client.get("/incidents/stats")
    assert agent_res.status_code == 200
    assert agent_res.json() == expected

    admin_res = admin_client.get("/incidents/stats")
    assert admin_res.status_code == 200
    assert admin_res.json() == expected
