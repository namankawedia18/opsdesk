from fastapi import FastAPI, HTTPException, Depends
from database import get_db
from pydantic import BaseModel
from sqlalchemy.orm import Session
from models import Incident as IncidentModel

class Incident(BaseModel):
    title : str
    description : str
    
class IncidentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None

app = FastAPI()

@app.get("/")
def home():
    return {"message": "Welcome to OpsDesk"}

@app.get("/incidents")
def get_incidents(db: Session = Depends(get_db)):
    incidents = db.query(IncidentModel).all()
    
    return incidents

@app.get("/incidents/{incident_id}")
def get_incident_by_id(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(IncidentModel).filter(IncidentModel.id == incident_id).first()
    
    if incident is None:
         raise HTTPException(status_code=404, detail="Incident not found")
     
    return incident
    

@app.post("/incidents")
def report_incident(incident: Incident, db: Session = Depends(get_db)):
    new_data = IncidentModel(
        title = incident.title,
        description = incident.description
    )
    
    db.add(new_data)
    db.commit()
    db.refresh(new_data)

    return new_data
    
@app.put("/incidents/{incident_id}")
def update_incident(
    incident_id: int,
    incident: Incident,
    db: Session = Depends(get_db)
):
    existing_incident = db.query(IncidentModel).filter(
        IncidentModel.id == incident_id
    ).first()

    if existing_incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")

    existing_incident.title = incident.title
    existing_incident.description = incident.description

    db.commit()
    db.refresh(existing_incident)

    return existing_incident


@app.delete("/incidents/{incident_id}")
def delete_incident(
    incident_id: int,
    db: Session = Depends(get_db)
):
    incident = db.query(IncidentModel).filter(
        IncidentModel.id == incident_id
    ).first()

    if incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")

    db.delete(incident)
    db.commit()

    return {"message": "Incident deleted successfully"}


@app.patch("/incidents/{incident_id}")
def patch_incident(
    incident_id: int,
    incident: IncidentUpdate,
    db: Session = Depends(get_db)
):
    existing_incident = db.query(IncidentModel).filter(
        IncidentModel.id == incident_id
    ).first()

    if existing_incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")

    updated_data = incident.model_dump(exclude_unset=True)

    for key, value in updated_data.items():
        setattr(existing_incident, key, value)

    db.commit()
    db.refresh(existing_incident)

    return existing_incident