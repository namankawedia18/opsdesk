from fastapi import FastAPI
from routers import incidents, users

app = FastAPI(
    title="OpsDesk API",
    description="AI-powered IT Incident Management System",
    version="1.0.0"
)

app.include_router(incidents.router)
app.include_router(users.router)

@app.get("/")
def home():
    return {"message": "Welcome to OpsDesk"}
