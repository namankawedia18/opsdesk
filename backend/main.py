from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import incidents, users

app = FastAPI(
    title="OpsDesk API",
    description="AI-powered IT Incident Management System",
    version="1.0.0"
)

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(incidents.router)
app.include_router(users.router)

@app.get("/")
def home():
    return {"message": "Welcome to OpsDesk"}
