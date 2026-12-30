
from models import Incident as IncidentModel, User


def test_valid_status_transition(agent_client, agent_user, db):
    create_response = agent_client.post(
        "/incidents/",
        json={
            "title": "Network issue",
            "description": "Network is unavailable.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    incident = db.query(IncidentModel).filter(
        IncidentModel.id == incident_id
    ).first()

    incident.assigned_to = agent_user.id
    db.commit()

    response = agent_client.patch(
        f"/incidents/{incident_id}/status",
        json={"status": "IN_PROGRESS"}
    )

    assert response.status_code == 200
    assert response.json()["status"] == "IN_PROGRESS"


def test_invalid_status_transition(agent_client, agent_user, db):
    create_response = agent_client.post(
        "/incidents/",
        json={
            "title": "Email issue",
            "description": "Cannot access email.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    incident = db.query(IncidentModel).filter(
        IncidentModel.id == incident_id
    ).first()

    incident.assigned_to = agent_user.id
    db.commit()

    response = agent_client.patch(
        f"/incidents/{incident_id}/status",
        json={"status": "RESOLVED"}
    )

    assert response.status_code == 400


def test_assign_incident_to_agent(admin_client, agent_user):
    create_response = admin_client.post(
        "/incidents/",
        json={
            "title": "Server issue",
            "description": "Server is unavailable.",
            "priority": "CRITICAL"
        }
    )

    incident_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": agent_user.id}
    )

    assert response.status_code == 200
    assert response.json()["assigned_to"] == agent_user.id


def test_cannot_assign_incident_to_employee(admin_client, test_user):
    create_response = admin_client.post(
        "/incidents/",
        json={
            "title": "Network issue",
            "description": "Network is down.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": test_user.id}
    )

    assert response.status_code == 400


def test_cannot_assign_to_inactive_agent(admin_client, db):
    inactive_agent = User(
        firebase_uid="inactive-agent-uid",
        full_name="Inactive Agent",
        email="inactive@example.com",
        role="IT_AGENT",
        is_active=False
    )

    db.add(inactive_agent)
    db.commit()
    db.refresh(inactive_agent)

    create_response = admin_client.post(
        "/incidents/",
        json={
            "title": "Server issue",
            "description": "Server is down.",
            "priority": "CRITICAL"
        }
    )

    incident_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": inactive_agent.id}
    )

    assert response.status_code == 403


def test_add_incident_comment(client, test_user):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Printer issue",
            "description": "Printer is offline.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.post(
        f"/incidents/{incident_id}/comments",
        json={"content": "I have reported this issue."}
    )

    assert response.status_code == 201
    assert response.json()["content"] == "I have reported this issue."
    assert response.json()["user_id"] == test_user.id


def test_get_incident_comments(client, test_user):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Email issue",
            "description": "Email is not working.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    client.post(
        f"/incidents/{incident_id}/comments",
        json={"content": "First comment"}
    )

    client.post(
        f"/incidents/{incident_id}/comments",
        json={"content": "Second comment"}
    )

    response = client.get(
        f"/incidents/{incident_id}/comments"
    )

    assert response.status_code == 200

    comments = response.json()

    assert len(comments) == 2
    assert comments[0]["content"] == "First comment"
    assert comments[1]["content"] == "Second comment"
    assert all(comment["user_id"] == test_user.id for comment in comments)


# AUTHORIZATION TESTS

def test_employee_cannot_assign_incident(client, test_user):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Network issue",
            "description": "Network is down.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": test_user.id}
    )

    assert response.status_code == 403


def test_employee_cannot_delete_incident(client):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Printer issue",
            "description": "Printer is not working.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.delete(f"/incidents/{incident_id}")

    assert response.status_code == 403


def test_it_agent_cannot_delete_incident(agent_client, agent_user):
    create_response = agent_client.post(
        "/incidents/",
        json={
            "title": "Server issue",
            "description": "Server is down.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = agent_client.delete(f"/incidents/{incident_id}")

    assert response.status_code == 403


def test_it_agent_cannot_assign_incident(agent_client, test_user):
    create_response = agent_client.post(
        "/incidents/",
        json={
            "title": "Server issue",
            "description": "Server is down.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = agent_client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": test_user.id}
    )

    assert response.status_code == 403
