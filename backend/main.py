from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

class Incident(BaseModel):
    title : str
    description : str
    
class IncidentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None

app = FastAPI()

incidents = [
  {
    "id": 1,
    "title": "Wi-Fi not working",
    "description": "Unable to access the internet."
  },
  {
    "id": 2,
    "title": "Laptop running slowly",
    "description": "System takes too long to boot."
  }
]

@app.get("/")
def home():
    return {"message": "Welcome to OpsDesk"}

@app.get("/incidents")
def get_incidents():
    return incidents

@app.get("/incidents/{incident_id}")
def get_incident_by_id(incident_id: int):
    for data in incidents:
        if data["id"] == incident_id:
            return data
        
    raise HTTPException(status_code=404, detail="Incident not found")

@app.post("/incidents")
def report_incident(incident: Incident):
    max_id = 0
    
    for data in incidents:
        max_id = max(max_id, data["id"])
        
    new_data = {
        "id": max_id+1,
        "title": incident.title,
        "description": incident.description
    }
    
    incidents.append(new_data)

    return new_data
    
@app.put("/incidents/{incident_id}")
def update_incident(incident_id: int, incident: Incident):
    for data in incidents:
        if incident_id == data["id"]:
            data["title"] = incident.title
            data["description"] = incident.description
            
            return data
        
    raise HTTPException(status_code=404, detail="Incident not found")

@app.delete("/incidents/{incident_id}")
def delete_incident(incident_id: int):
    for index, data in enumerate(incidents):
        if data["id"] == incident_id:
            del incidents[index]
            
            return {"message": "Incident deleted successfully"}
        
    raise HTTPException(status_code=404, detail="Incident not found")

@app.patch("/incidents/{incident_id}")
def patch_incident(incident_id: int, incident: IncidentUpdate):

    for data in incidents:
        if data["id"] == incident_id:

            updated_data = incident.model_dump(exclude_unset=True)

            data.update(updated_data)

            return data

    raise HTTPException(status_code=404, detail="Incident not found")