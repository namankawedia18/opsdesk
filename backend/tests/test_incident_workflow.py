
def test_valid_status_transition(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Network issue",
            "description": "Network is unavailable.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}/status",
        json={"status": "IN_PROGRESS"}
    )

    assert response.status_code == 200
    assert response.json()["status"] == "IN_PROGRESS"


def test_invalid_status_transition(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Email issue",
            "description": "Cannot access email.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    # OPEN cannot transition directly to RESOLVED
    response = client.patch(
        f"/incidents/{incident_id}/status",
        json={"status": "RESOLVED"}
    )

    assert response.status_code == 400


def test_assign_incident_to_agent(client, test_user, db):
    from models import User

    agent = User(
        firebase_uid="test-agent-uid",
        full_name="Test IT Agent",
        email="agent@example.com",
        role="IT_AGENT",
        is_active=True
    )

    db.add(agent)
    db.commit()
    db.refresh(agent)

    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Server issue",
            "description": "Server is unavailable.",
            "priority": "CRITICAL"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": agent.id}
    )

    assert response.status_code == 200
    assert response.json()["assigned_to"] == agent.id


from models import User


def test_cannot_assign_incident_to_employee(client, test_user, db):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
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

    assert response.status_code == 400


def test_cannot_assign_to_inactive_agent(client, test_user, db):
    agent = User(
        firebase_uid="inactive-agent-uid",
        full_name="Inactive Agent",
        email="inactive@example.com",
        role="IT_AGENT",
        is_active=False
    )

    db.add(agent)
    db.commit()
    db.refresh(agent)

    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Server issue",
            "description": "Server is down.",
            "priority": "CRITICAL"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.patch(
        f"/incidents/{incident_id}/assign",
        json={"assigned_to": agent.id}
    )

    assert response.status_code == 403


def test_add_incident_comment(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Printer issue",
            "description": "Printer is offline.",
            "priority": "MEDIUM"
        }
    )

    incident_id = create_response.json()["id"]

    response = client.post(
        f"/incidents/{incident_id}/comments",
        params={"user_id": test_user.id},
        json={"content": "I have reported this issue."}
    )

    assert response.status_code == 201
    assert response.json()["content"] == "I have reported this issue."
    assert response.json()["user_id"] == test_user.id


def test_get_incident_comments(client, test_user):
    create_response = client.post(
        "/incidents/",
        params={"created_by": test_user.id},
        json={
            "title": "Email issue",
            "description": "Email is not working.",
            "priority": "HIGH"
        }
    )

    incident_id = create_response.json()["id"]

    client.post(
        f"/incidents/{incident_id}/comments",
        params={"user_id": test_user.id},
        json={"content": "First comment"}
    )

    client.post(
        f"/incidents/{incident_id}/comments",
        params={"user_id": test_user.id},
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
