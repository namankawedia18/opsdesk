
import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient
from security import get_current_user

from models import User

# Load test environment before importing the application database
test_env_path = Path(__file__).resolve().parents[1] / ".env.test"
load_dotenv(test_env_path, override=True)

TEST_DATABASE_URL = os.getenv("DATABASE_URL")

if not TEST_DATABASE_URL:
    raise ValueError("Test DATABASE_URL is not configured")

from database import Base, get_db
from main import app
import models  # Register all SQLAlchemy models


# Create a separate engine for automated tests
test_engine = create_engine(TEST_DATABASE_URL)


@pytest.fixture
def db():
    # Create a clean database schema for each test
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    connection = test_engine.connect()
    transaction = connection.begin()

    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint"
    )

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db, test_user):
    # Override database dependency
    def override_get_db():
        yield db

    # Override authentication dependency
    def override_get_current_user():
        return test_user

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()

@pytest.fixture
def test_user(db):
    # Create a test employee
    user = User(
        firebase_uid="test-firebase-uid",
        full_name="Test Employee",
        email="test@example.com",
        role="EMPLOYEE",
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@pytest.fixture
def admin_user(db):
    user = User(
        firebase_uid="test-admin-uid",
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
def agent_user(db):
    user = User(
        firebase_uid="test-agent-uid",
        full_name="Test IT Agent",
        email="agent@example.com",
        role="IT_AGENT",
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@pytest.fixture
def admin_client(client, admin_user):
    client.app.dependency_overrides[get_current_user] = lambda: admin_user
    return client


@pytest.fixture
def agent_client(client, agent_user):
    client.app.dependency_overrides[get_current_user] = lambda: agent_user
    return client