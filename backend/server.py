from fastapi import FastAPI, APIRouter, HTTPException, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime
import bcrypt
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============= MODELS =============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "staff"  # staff, doctor, nurse

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str

class Document(BaseModel):
    type: str  # consent_form, test_result, imaging, other
    name: str
    data: str  # base64 encoded
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

class Medication(BaseModel):
    name: str
    dosage: str
    frequency: str

class MedicalHistoryChecklist(BaseModel):
    hypertension: bool = False
    diabetes: bool = False
    smoking: bool = False
    stroke: bool = False
    pci: bool = False
    rib_fracture: bool = False
    renal_failure: bool = False

class MedicationChecklist(BaseModel):
    beta_blocker: bool = False
    ace_inhibitor: bool = False
    anticoagulation: bool = False
    clopidogrel_ticagrelor: bool = False
    clopidogrel_last_dose: Optional[str] = None  # ISO date string

class BloodWork(BaseModel):
    blood_urea: Optional[str] = ""
    serum_creatinine: Optional[str] = ""
    hb: Optional[str] = ""
    hba1c: Optional[str] = ""
    homocysteine: Optional[str] = ""
    ldl: Optional[str] = ""

class Investigations(BaseModel):
    echocardiogram: bool = False
    echo_ef: Optional[int] = None  # 25-50 in increments of 5
    mr: bool = False  # Mitral Regurgitation
    cxr: bool = False
    ct_scan: bool = False
    pft: bool = False

class ProcedurePlanned(BaseModel):
    procedure_description: Optional[str] = ""
    valve_choice: Optional[str] = ""
    robotics: bool = False

class PatientCreate(BaseModel):
    # Basic Info
    name: str
    age: int
    gender: str
    contact: str
    email: Optional[str] = None
    mrn: str

    # Body measurements
    height_feet: Optional[int] = None
    height_inches: Optional[int] = None
    weight_kg: Optional[float] = None
    bsa: Optional[float] = None
    gfr: Optional[float] = None

    # Vitals
    blood_pressure: Optional[str] = ""
    heart_rate: Optional[str] = ""
    temperature: Optional[str] = ""
    room_sao2: Optional[str] = ""

    # Medical History Checklist
    medical_history: MedicalHistoryChecklist = MedicalHistoryChecklist()
    previous_surgeries: Optional[str] = ""
    allergies: Optional[str] = ""

    # Current Medications Checklist
    medication_checklist: MedicationChecklist = MedicationChecklist()
    medications: List[Medication] = []

    # Blood Work
    blood_work: BloodWork = BloodWork()

    # Investigations
    investigations: Investigations = Investigations()

    # Procedure Planned
    procedure_planned: ProcedurePlanned = ProcedurePlanned()

    # Surgery Info
    surgery_date: Optional[str] = None
    procedure_type: Optional[str] = ""
    surgeon_name: Optional[str] = ""
    imaging_notes: Optional[str] = ""

    # Status
    status: str = "pending"
    notes: Optional[str] = ""

class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    contact: Optional[str] = None
    email: Optional[str] = None
    mrn: Optional[str] = None
    height_feet: Optional[int] = None
    height_inches: Optional[int] = None
    weight_kg: Optional[float] = None
    bsa: Optional[float] = None
    gfr: Optional[float] = None
    blood_pressure: Optional[str] = None
    heart_rate: Optional[str] = None
    temperature: Optional[str] = None
    room_sao2: Optional[str] = None
    medical_history: Optional[MedicalHistoryChecklist] = None
    previous_surgeries: Optional[str] = None
    allergies: Optional[str] = None
    medication_checklist: Optional[MedicationChecklist] = None
    medications: Optional[List[Medication]] = None
    blood_work: Optional[BloodWork] = None
    investigations: Optional[Investigations] = None
    procedure_planned: Optional[ProcedurePlanned] = None
    surgery_date: Optional[str] = None
    procedure_type: Optional[str] = None
    surgeon_name: Optional[str] = None
    imaging_notes: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class Patient(BaseModel):
    id: str
    name: str
    age: int
    gender: str
    contact: str
    email: Optional[str] = None
    mrn: str
    height_feet: Optional[int] = None
    height_inches: Optional[int] = None
    weight_kg: Optional[float] = None
    bsa: Optional[float] = None
    gfr: Optional[float] = None
    blood_pressure: str = ""
    heart_rate: str = ""
    temperature: str = ""
    room_sao2: str = ""
    medical_history: MedicalHistoryChecklist = MedicalHistoryChecklist()
    previous_surgeries: str = ""
    allergies: str = ""
    medication_checklist: MedicationChecklist = MedicationChecklist()
    medications: List[Medication] = []
    blood_work: BloodWork = BloodWork()
    investigations: Investigations = Investigations()
    procedure_planned: ProcedurePlanned = ProcedurePlanned()
    surgery_date: Optional[str] = None
    procedure_type: str = ""
    surgeon_name: str = ""
    imaging_notes: str = ""
    status: str = "pending"
    notes: str = ""
    documents: List[Document] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

# ============= HELPER FUNCTIONS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

async def create_notification(notif_type: str, title: str, message: str, patient_id: str = "", patient_name: str = ""):
    notif = {
        "id": str(uuid.uuid4()),
        "type": notif_type,
        "title": title,
        "message": message,
        "patient_id": patient_id,
        "patient_name": patient_name,
        "read": False,
        "created_at": datetime.utcnow(),
    }
    await db.notifications.insert_one(notif)
    return notif

# ============= AUTH ROUTES =============

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user.dict()
    user_dict["password"] = hash_password(user.password)
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.utcnow()
    
    await db.users.insert_one(user_dict)
    
    return UserResponse(
        id=user_dict["id"],
        email=user_dict["email"],
        name=user_dict["name"],
        role=user_dict["role"]
    )

@api_router.post("/auth/login", response_model=UserResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"]
    )

# ============= PATIENT ROUTES =============

@api_router.post("/patients", response_model=Patient)
async def create_patient(patient: PatientCreate):
    patient_dict = patient.dict()
    patient_dict["id"] = str(uuid.uuid4())
    patient_dict["documents"] = []
    patient_dict["created_at"] = datetime.utcnow()
    patient_dict["updated_at"] = datetime.utcnow()
    
    await db.patients.insert_one(patient_dict)
    
    # Notification: new patient added
    await create_notification(
        "new_patient", "New Patient Added",
        f"{patient.name} (MRN: {patient.mrn}) has been added",
        patient_dict["id"], patient.name
    )
    # Notification: surgery date scheduled
    if patient.surgery_date:
        await create_notification(
            "surgery_scheduled", "Surgery Scheduled",
            f"Surgery for {patient.name} scheduled on {patient.surgery_date}",
            patient_dict["id"], patient.name
        )
    
    return Patient(**patient_dict)

@api_router.get("/patients", response_model=List[Patient])
async def get_patients():
    patients = await db.patients.find().sort("created_at", -1).to_list(1000)
    return [Patient(**patient) for patient in patients]

@api_router.get("/patients/search")
async def search_patients(query: str):
    # Search by name, MRN, or contact
    patients = await db.patients.find({
        "$or": [
            {"name": {"$regex": query, "$options": "i"}},
            {"mrn": {"$regex": query, "$options": "i"}},
            {"contact": {"$regex": query, "$options": "i"}}
        ]
    }).to_list(1000)
    return [Patient(**patient) for patient in patients]

@api_router.get("/patients/filter/{status}")
async def filter_patients(status: str):
    patients = await db.patients.find({"status": status}).sort("created_at", -1).to_list(1000)
    return [Patient(**patient) for patient in patients]

@api_router.get("/patients/{patient_id}", response_model=Patient)
async def get_patient(patient_id: str):
    patient = await db.patients.find_one({"id": patient_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return Patient(**patient)

@api_router.put("/patients/{patient_id}", response_model=Patient)
async def update_patient(patient_id: str, updates: PatientUpdate):
    patient = await db.patients.find_one({"id": patient_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    old_status = patient.get("status", "")
    old_surgery_date = patient.get("surgery_date", "")
    patient_name = patient.get("name", "Unknown")
    
    update_dict = {k: v for k, v in updates.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.utcnow()
    
    await db.patients.update_one({"id": patient_id}, {"$set": update_dict})
    
    # Notification: status change
    new_status = update_dict.get("status")
    if new_status and new_status != old_status:
        await create_notification(
            "status_change", "Status Changed",
            f"{patient_name} status: {old_status} → {new_status}",
            patient_id, patient_name
        )
    
    # Notification: surgery date changed
    new_surgery_date = update_dict.get("surgery_date")
    if new_surgery_date and new_surgery_date != old_surgery_date:
        action = "rescheduled" if old_surgery_date else "scheduled"
        await create_notification(
            "surgery_scheduled", f"Surgery {action.title()}",
            f"Surgery for {patient_name} {action} to {new_surgery_date}",
            patient_id, patient_name
        )
    
    updated_patient = await db.patients.find_one({"id": patient_id})
    return Patient(**updated_patient)

@api_router.delete("/patients/{patient_id}")
async def delete_patient(patient_id: str):
    result = await db.patients.delete_one({"id": patient_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Patient not found")
    return {"message": "Patient deleted successfully"}

@api_router.post("/patients/{patient_id}/documents")
async def add_document(patient_id: str, document: Document):
    patient = await db.patients.find_one({"id": patient_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    doc_dict = document.dict()
    
    await db.patients.update_one(
        {"id": patient_id},
        {"$push": {"documents": doc_dict}}
    )
    
    return {"message": "Document added successfully"}

# ============= NOTIFICATION ROUTES =============

@api_router.get("/notifications")
async def get_notifications(limit: int = 50):
    notifs = await db.notifications.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return notifs

@api_router.get("/notifications/unread")
async def get_unread_notifications():
    notifs = await db.notifications.find({"read": False}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifs

@api_router.get("/notifications/unread/count")
async def get_unread_count():
    count = await db.notifications.count_documents({"read": False})
    return {"count": count}

@api_router.get("/notifications/updated-patients")
async def get_updated_patient_ids():
    """Returns list of patient IDs that have unread notifications."""
    pipeline = [
        {"$match": {"read": False}},
        {"$group": {"_id": "$patient_id"}},
    ]
    results = await db.notifications.aggregate(pipeline).to_list(1000)
    return [r["_id"] for r in results if r["_id"]]

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str):
    await db.notifications.update_one({"id": notif_id}, {"$set": {"read": True}})
    return {"message": "Marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_read():
    await db.notifications.update_many({"read": False}, {"$set": {"read": True}})
    return {"message": "All marked as read"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
