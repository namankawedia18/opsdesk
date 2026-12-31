<div align="center">

<h1>OpsDesk</h1>
<h3>IT Incident Management System</h3>

<p>
A backend-focused full-stack IT incident tracking system with role-based access control, validated status workflows, and Firebase token authentication.
</p>

<p>
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-0.168.5-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.1.10-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white" alt="SQLAlchemy" />
  <img src="https://img.shields.io/badge/Alembic-1.20.1-6BA81E?style=flat-square" alt="Alembic" />
  <img src="https://img.shields.io/badge/Firebase-Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Vite-8.4.6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
</p>

<p>
  <a href="#local-setup">Local setup</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#api-reference">API reference</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#author">Author</a>
</p>

</div>

---

## How it works

OpsDesk centralizes internal IT support behind a FastAPI REST API where every action is scoped by the user's role in MySQL:

- **Employees** submit IT incidents, track and edit their own tickets, and follow up with support staff through comments.
- **IT Agents** have organization-wide incident visibility and investigate, update details, transition statuses, and comment on incidents assigned to them.
- **Admins** oversee all incidents, assign or reassign tickets to active IT agents, delete incidents when required, and manage user roles and account status.

**Core capabilities:**
- **Incident reporting & tracking**: Create tickets with priority levels (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) and perform full (`PUT`) or partial (`PATCH`) updates.
- **Role-based access control**: Server-enforced permissions across `EMPLOYEE`, `IT_AGENT`, and `ADMIN`, with deactivated accounts blocked from all protected routes.
- **Assignment & status workflow**: Admin-only agent assignment paired with a validated status lifecycle (`OPEN`, `IN_PROGRESS`, `WAITING_FOR_USER`, `RESOLVED`, `CLOSED`).
- **Comments & collaboration**: Chronological incident discussion threads restricted to the ticket creator, assigned agent, and admins.
- **Search, filtering, pagination & stats**: Case-insensitive search with SQL wildcard escaping, status/priority filters, sorting, paginated listings, and role-scoped dashboard statistics.

---

## Screenshots

![OpsDesk Landing Page](docs/screenshots/landing-page.png)

![OpsDesk Login Page](docs/screenshots/login.png)

![OpsDesk Dashboard](docs/screenshots/dashboard.png)

![OpsDesk Incident Details](docs/screenshots/incident-details.png)

![OpsDesk Admin User Management](docs/screenshots/admin-users.png)

---

## Technology Stack

| Layer | Tools |
| :--- | :--- |
| **Interface** | React, React Router, Vite, CSS |
| **API** | Python, FastAPI, Pydantic, Uvicorn |
| **Data** | MySQL, SQLAlchemy, PyMySQL, Alembic |
| **Authentication** | Firebase Authentication, Firebase Admin SDK |
| **Testing & Linting** | Pytest, FastAPI TestClient, Oxlint |

---

## Local Setup

### Prerequisites
- **Python 3.11+** and **Node.js 20.19+ or 22.12+** (required by Vite 8)
- **MySQL Server**
- **Firebase Project** (Email/Password and Google Sign-In enabled, Web App config, and a Firebase Admin Service Account JSON file)

### 1. Clone and install backend dependencies

**Windows (PowerShell):**
```powershell
git clone https://github.com/namankawedia18/opsdesk.git
cd opsdesk
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
git clone https://github.com/namankawedia18/opsdesk.git
cd opsdesk
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Create MySQL databases

```sql
CREATE DATABASE opsdesk_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE opsdesk_test_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Configure backend environment & run migrations

Place your Firebase service account file at `backend/firebase-service-account.json`, then create `backend/.env` and `backend/.env.test`:

**`backend/.env`:**
```env
DATABASE_URL=mysql+pymysql://<db_user>:<db_password>@localhost:3306/opsdesk_db
FIREBASE_CREDENTIALS_PATH=firebase-service-account.json
```

**`backend/.env.test`:**
```env
DATABASE_URL=mysql+pymysql://<db_user>:<db_password>@localhost:3306/opsdesk_test_db
```

Apply Alembic migrations from `backend/`:
```powershell
cd backend
alembic upgrade head
```

### 4. Configure and install the frontend

From the repository root:

**Windows (PowerShell):**
```powershell
cd frontend
Copy-Item .env.example .env
npm install
```

**macOS / Linux:**
```bash
cd frontend
cp .env.example .env
npm install
```

Populate `frontend/.env` with `VITE_API_BASE_URL=http://127.0.0.1:8000` and your Firebase Web SDK keys (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`).

### 5. Run the application

Start the backend (from `backend/`):
```powershell
uvicorn main:app --reload
```

Start the frontend in a second terminal (from `frontend/`):
```powershell
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API & Swagger Docs**: `http://127.0.0.1:8000/docs`

> Newly registered accounts default to `EMPLOYEE`. To bootstrap your first administrator, update that user's `role` to `'ADMIN'` in `opsdesk_db`, then manage users from `/admin/users`.

---

## Architecture

```mermaid
flowchart LR
    React["React Frontend (Vite)"] -->|"REST API + Bearer ID Token"| FastAPI["FastAPI Backend"]
    React <-->|"Email/Password & Google Auth"| Firebase["Firebase Authentication"]
    FastAPI -->|"verify_id_token(check_revoked=True)"| FirebaseAdmin["Firebase Admin SDK"]
    FastAPI -->|"ORM Queries"| SQLAlchemy["SQLAlchemy"]
    SQLAlchemy -->|"PyMySQL"| MySQL[("MySQL (opsdesk_db)")]
```

<details>
<summary>Authentication flow and backend authorization details</summary>

1. **Client Sign-In & Token Attachment**: Users authenticate through the Firebase Web SDK (`authService.js`). Every API request via `apiClient.js` attaches `Authorization: Bearer <firebase_id_token>`, and performs a single silent token refresh (`getIdToken(true)`) if a `401` is returned.
2. **Profile Synchronization**: On sign-in or registration, `AuthContext` / `useBackendUserSync` calls `POST /users/me` to verify the token and fetch or provision the user's record in MySQL (`EMPLOYEE` by default; client-supplied role payloads are ignored).
3. **Server-Side Token Verification**: `security.py` validates incoming tokens via `firebase_admin.auth.verify_id_token(token, check_revoked=True)`. Invalid, expired, or revoked tokens return `401 Unauthorized`.
4. **RBAC & Data Scoping**:
   - `get_current_user` loads the MySQL `User` by `firebase_uid` and blocks deactivated users (`is_active = False`) with `403 Forbidden`.
   - `require_admin` restricts user administration routes to `ADMIN`.
   - `incident_service.py` enforces resource-level checks (`check_incident_permission` and `_scope_incidents_query`), ensuring employees only see/edit/comment on their own tickets and IT agents only mutate or comment on tickets assigned to them.
5. **Status State Machine**: `PATCH /incidents/{incident_id}/status` validates transitions against `STATUS_TRANSITIONS` (`OPEN` → `IN_PROGRESS`/`CLOSED`, `IN_PROGRESS` ↔ `WAITING_FOR_USER` → `RESOLVED`, `RESOLVED` → `CLOSED`/`OPEN`, `CLOSED` → `OPEN`).

</details>

---

## Database Design

OpsDesk uses three relational tables managed by SQLAlchemy (`backend/models.py`) and Alembic migrations:

- **`User` (`users`)**: Stores `firebase_uid` (unique), `full_name`, `email` (unique), `role` (`EMPLOYEE`, `IT_AGENT`, `ADMIN` enforced via check constraint), `is_active`, and `created_at`.
- **`Incident` (`incidents`)**: Stores `title`, `description`, `status` (default `OPEN`), `priority` (default `MEDIUM`), timestamps (`created_at`, `updated_at`), `created_by` (`FK -> users.id`, `ON DELETE SET NULL`), and `assigned_to` (`FK -> users.id`, `ON DELETE SET NULL`).
- **`IncidentComment` (`incident_comments`)**: Stores `incident_id` (`FK -> incidents.id`, `ON DELETE CASCADE`), `user_id` (`FK -> users.id`, `ON DELETE CASCADE`), `content`, and `created_at`.

<details>
<summary>Entity-Relationship Diagram</summary>

```mermaid
erDiagram
    USERS ||--o{ INCIDENTS : "creates (created_by)"
    USERS ||--o{ INCIDENTS : "assigned to (assigned_to)"
    USERS ||--o{ INCIDENT_COMMENTS : "writes (user_id)"
    INCIDENTS ||--o{ INCIDENT_COMMENTS : "contains (incident_id)"

    USERS {
        int id PK
        string firebase_uid UK
        string full_name
        string email UK
        string role
        boolean is_active
        datetime created_at
    }

    INCIDENTS {
        int id PK
        string title
        text description
        string status
        string priority
        datetime created_at
        datetime updated_at
        int created_by FK
        int assigned_to FK
    }

    INCIDENT_COMMENTS {
        int id PK
        int incident_id FK
        int user_id FK
        text content
        datetime created_at
    }
```

</details>

---

## API Reference

Interactive OpenAPI docs are available at `/docs` and `/redoc` when the FastAPI server is running.

| Group | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **User / Profile** | `GET` | `/` | Public | Root health check returning welcome JSON. |
| **User / Profile** | `POST` | `/users/me` | Authenticated Firebase User | Verify token and get or create local MySQL user (`EMPLOYEE` default; blocks inactive users). |
| **Incidents** | `POST` | `/incidents/` | Active User | Create a new incident (`201 Created`). |
| **Incidents** | `GET` | `/incidents/` | Active User (Scoped) | List paginated incidents with `status`, `priority`, `sort_order`, and `search` filters. |
| **Incidents** | `GET` | `/incidents/stats` | Active User (Scoped) | Get incident counts (`total`, `open`, `in_progress`, `resolved`, `critical`). |
| **Incidents** | `GET` | `/incidents/{incident_id}` | Creator, `IT_AGENT`, `ADMIN` | Retrieve incident details by ID. |
| **Incidents** | `PUT` | `/incidents/{incident_id}` | Creator, Assigned `IT_AGENT`, `ADMIN` | Replace `title`, `description`, and `priority`. |
| **Incidents** | `PATCH` | `/incidents/{incident_id}` | Creator, Assigned `IT_AGENT`, `ADMIN` | Partially update `title`, `description`, or `priority`. |
| **Incidents** | `DELETE` | `/incidents/{incident_id}` | `ADMIN` | Delete an incident and its cascaded comments. |
| **Incidents** | `PATCH` | `/incidents/{incident_id}/status` | Assigned `IT_AGENT`, `ADMIN` | Transition incident status along permitted workflow edges. |
| **Incidents** | `PATCH` | `/incidents/{incident_id}/assign` | `ADMIN` | Assign or reassign an incident to an active `IT_AGENT`. |
| **Incident Comments** | `POST` | `/incidents/{incident_id}/comments` | Creator, Assigned `IT_AGENT`, `ADMIN` | Add a comment (`201 Created`). |
| **Incident Comments** | `GET` | `/incidents/{incident_id}/comments` | Creator, Assigned `IT_AGENT`, `ADMIN` | List comments chronologically (`created_at ASC, id ASC`). |
| **Admin User Management** | `GET` | `/users/` | `ADMIN` | List users with optional `role` and `is_active` filters. |
| **Admin User Management** | `GET` | `/users/{user_id}` | `ADMIN` | Retrieve a user by numeric ID. |
| **Admin User Management** | `GET` | `/users/by-email/{email}` | `ADMIN` | Retrieve a user by email address. |
| **Admin User Management** | `PATCH` | `/users/{user_id}/role` | `ADMIN` | Change a user's role (admins cannot change their own role). |
| **Admin User Management** | `PATCH` | `/users/{user_id}/deactivate` | `ADMIN` | Deactivate a user account (admins cannot deactivate themselves). |
| **Admin User Management** | `PATCH` | `/users/{user_id}/activate` | `ADMIN` | Reactivate a deactivated user account. |

---

## Testing

### Backend (`pytest`)

The backend test suite in `backend/tests/` (`test_health.py`, `test_incidents.py`, `test_incident_workflow.py`, `test_security.py`, `test_users.py`) uses `backend/.env.test` (`opsdesk_test_db`), resetting tables cleanly per test with savepoint rollback transactions and role-specific `TestClient` fixtures.

- **Latest local run (`pytest -v`)**: **55 passed, 0 failed** in `30.41s` (with one non-blocking `StarletteDeprecationWarning` regarding the use of `httpx` with `starlette.testclient`).

```powershell
cd backend
pytest -v
```

### Frontend (`oxlint` & `vite build`)

Verified in `frontend/`: `npm run lint` passed with 0 warnings and 0 errors across 46 files, and `npm run build` completed cleanly.

```powershell
cd frontend
npm run lint
npm run build
```

---

## Author

**Naman Kawedia** · GitHub: [https://github.com/namankawedia18](https://github.com/namankawedia18)

B.Tech Computer Science and Engineering (AI & ML) · Vishwakarma Institute of Technology, Pune
