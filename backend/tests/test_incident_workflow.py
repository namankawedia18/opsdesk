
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
    assert response.json()["author_name"] == test_user.full_name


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
    assert all(comment["author_name"] == test_user.full_name for comment in comments)


def test_employee_cannot_access_another_employees_comments(
    client, db, test_user
):
    other_employee = User(
        firebase_uid="other-employee-uid",
        full_name="Other Employee",
        email="other.employee@example.com",
        role="EMPLOYEE",
        is_active=True
    )
    db.add(other_employee)
    db.commit()
    db.refresh(other_employee)

    other_incident = IncidentModel(
        title="Other employee issue",
        description="Cannot open VPN.",
        priority="HIGH",
        created_by=other_employee.id
    )
    db.add(other_incident)
    db.commit()
    db.refresh(other_incident)

    get_response = client.get(f"/incidents/{other_incident.id}/comments")
    post_response = client.post(
        f"/incidents/{other_incident.id}/comments",
        json={"content": "Trying to comment"}
    )

    assert get_response.status_code == 403
    assert post_response.status_code == 403


def test_assigned_agent_can_view_and_add_comments(
    agent_client, agent_user, test_user, db
):
    incident = IncidentModel(
        title="Laptop dock issue",
        description="External monitor flickers.",
        priority="MEDIUM",
        created_by=test_user.id,
        assigned_to=agent_user.id
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    post_response = agent_client.post(
        f"/incidents/{incident.id}/comments",
        json={"content": "Investigating driver version."}
    )
    get_response = agent_client.get(f"/incidents/{incident.id}/comments")

    assert post_response.status_code == 201
    assert post_response.json()["author_name"] == agent_user.full_name
    assert get_response.status_code == 200
    assert len(get_response.json()) == 1
    assert get_response.json()[0]["content"] == "Investigating driver version."


def test_unassigned_or_other_agent_cannot_access_comments(
    agent_client, agent_user, test_user, db
):
    other_agent = User(
        firebase_uid="other-agent-uid",
        full_name="Other Agent",
        email="other.agent@example.com",
        role="IT_AGENT",
        is_active=True
    )
    db.add(other_agent)
    db.commit()
    db.refresh(other_agent)

    unassigned_incident = IncidentModel(
        title="Unassigned issue",
        description="Needs triage.",
        priority="LOW",
        created_by=test_user.id,
        assigned_to=None
    )
    other_assigned_incident = IncidentModel(
        title="Assigned elsewhere",
        description="Handled by another agent.",
        priority="MEDIUM",
        created_by=test_user.id,
        assigned_to=other_agent.id
    )
    db.add_all([unassigned_incident, other_assigned_incident])
    db.commit()
    db.refresh(unassigned_incident)
    db.refresh(other_assigned_incident)

    for target in (unassigned_incident, other_assigned_incident):
        get_res = agent_client.get(f"/incidents/{target.id}/comments")
        post_res = agent_client.post(
            f"/incidents/{target.id}/comments",
            json={"content": "Unauthorized agent comment"}
        )
        assert get_res.status_code == 403
        assert post_res.status_code == 403


def test_admin_can_view_and_add_comments_on_any_incident(
    admin_client, admin_user, test_user, db
):
    incident = IncidentModel(
        title="Database latency",
        description="Queries timing out.",
        priority="CRITICAL",
        created_by=test_user.id,
        assigned_to=None
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    post_response = admin_client.post(
        f"/incidents/{incident.id}/comments",
        json={"content": "Escalating to database team."}
    )
    get_response = admin_client.get(f"/incidents/{incident.id}/comments")

    assert post_response.status_code == 201
    assert post_response.json()["author_name"] == admin_user.full_name
    assert get_response.status_code == 200
    assert len(get_response.json()) == 1
    assert get_response.json()[0]["content"] == "Escalating to database team."


def test_empty_or_whitespace_comment_rejected(client, test_user):
    create_response = client.post(
        "/incidents/",
        json={
            "title": "Keyboard issue",
            "description": "Keys stick intermittently.",
            "priority": "LOW"
        }
    )
    incident_id = create_response.json()["id"]

    empty_response = client.post(
        f"/incidents/{incident_id}/comments",
        json={"content": ""}
    )
    whitespace_response = client.post(
        f"/incidents/{incident_id}/comments",
        json={"content": "   \n\t  "}
    )

    assert empty_response.status_code == 422
    assert whitespace_response.status_code == 422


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
