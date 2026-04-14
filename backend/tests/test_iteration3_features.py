"""
Backend API Tests for Iteration 3 Features
Tests: Body measurements (height, weight, BSA, GFR), Room SaO2, Medication checklist with Clopidogrel last dose
"""
import pytest
import requests
import os
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load frontend .env to get EXPO_PUBLIC_BACKEND_URL
frontend_env = Path(__file__).parent.parent.parent / 'frontend' / '.env'
load_dotenv(frontend_env)

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL').rstrip('/')


class TestBodyMeasurements:
    """Body measurements tests: height (feet/inches), weight (kg), BSA, GFR"""

    def test_create_patient_with_body_measurements(self):
        """Test creating a patient with height, weight, BSA, GFR"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_BodyMeasure_{timestamp}",
            "age": 45,
            "gender": "Male",
            "contact": "555-1111",
            "mrn": f"TEST_BM_{timestamp}",
            "height_feet": 5,
            "height_inches": 10,
            "weight_kg": 75.5,
            "bsa": 1.92,
            "gfr": 85.5,
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify body measurement fields
        assert created_patient["height_feet"] == 5
        assert created_patient["height_inches"] == 10
        assert created_patient["weight_kg"] == 75.5
        assert created_patient["bsa"] == 1.92
        assert created_patient["gfr"] == 85.5

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["height_feet"] == 5
        assert fetched_patient["height_inches"] == 10
        assert fetched_patient["weight_kg"] == 75.5
        assert fetched_patient["bsa"] == 1.92
        assert fetched_patient["gfr"] == 85.5

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_without_body_measurements(self):
        """Test creating patient without body measurements (should be null)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_NoBM_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-2222",
            "mrn": f"TEST_NBM_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify body measurements are null
        assert created_patient["height_feet"] is None
        assert created_patient["height_inches"] is None
        assert created_patient["weight_kg"] is None
        assert created_patient["bsa"] is None
        assert created_patient["gfr"] is None

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_body_measurements(self):
        """Test updating patient body measurements"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient without body measurements
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateBM_{timestamp}",
            "age": 55,
            "gender": "Male",
            "contact": "555-3333",
            "mrn": f"TEST_UBM_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update with body measurements
        update_payload = {
            "height_feet": 6,
            "height_inches": 2,
            "weight_kg": 90.0,
            "bsa": 2.15,
            "gfr": 75.0
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["height_feet"] == 6
        assert updated_patient["height_inches"] == 2
        assert updated_patient["weight_kg"] == 90.0
        assert updated_patient["bsa"] == 2.15
        assert updated_patient["gfr"] == 75.0

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["height_feet"] == 6
        assert fetched_patient["height_inches"] == 2
        assert fetched_patient["weight_kg"] == 90.0
        assert fetched_patient["bsa"] == 2.15
        assert fetched_patient["gfr"] == 75.0

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestRoomSaO2:
    """Room air SaO2 field tests"""

    def test_create_patient_with_room_sao2(self):
        """Test creating a patient with room_sao2"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_SaO2_{timestamp}",
            "age": 60,
            "gender": "Female",
            "contact": "555-4444",
            "mrn": f"TEST_SAO2_{timestamp}",
            "room_sao2": "98",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify room_sao2 field
        assert created_patient["room_sao2"] == "98"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["room_sao2"] == "98"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_room_sao2(self):
        """Test updating patient room_sao2"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateSaO2_{timestamp}",
            "age": 65,
            "gender": "Male",
            "contact": "555-5555",
            "mrn": f"TEST_USAO2_{timestamp}",
            "room_sao2": "95",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update room_sao2
        update_payload = {"room_sao2": "97"}
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["room_sao2"] == "97"

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["room_sao2"] == "97"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestMedicationChecklist:
    """Medication checklist tests: beta_blocker, ace_inhibitor, anticoagulation, clopidogrel_ticagrelor, clopidogrel_last_dose"""

    def test_create_patient_with_medication_checklist(self):
        """Test creating a patient with medication checklist"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_MedChecklist_{timestamp}",
            "age": 70,
            "gender": "Male",
            "contact": "555-6666",
            "mrn": f"TEST_MC_{timestamp}",
            "medication_checklist": {
                "beta_blocker": True,
                "ace_inhibitor": True,
                "anticoagulation": False,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": "2026-01-15"
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify medication_checklist field
        assert "medication_checklist" in created_patient
        assert created_patient["medication_checklist"]["beta_blocker"] == True
        assert created_patient["medication_checklist"]["ace_inhibitor"] == True
        assert created_patient["medication_checklist"]["anticoagulation"] == False
        assert created_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert created_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-15"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medication_checklist"]["beta_blocker"] == True
        assert fetched_patient["medication_checklist"]["ace_inhibitor"] == True
        assert fetched_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert fetched_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-15"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_default_medication_checklist(self):
        """Test creating patient without medication_checklist uses defaults (all false, null date)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_DefaultMC_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-7777",
            "mrn": f"TEST_DMC_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify default medication_checklist (all false, null date)
        assert "medication_checklist" in created_patient
        assert created_patient["medication_checklist"]["beta_blocker"] == False
        assert created_patient["medication_checklist"]["ace_inhibitor"] == False
        assert created_patient["medication_checklist"]["anticoagulation"] == False
        assert created_patient["medication_checklist"]["clopidogrel_ticagrelor"] == False
        assert created_patient["medication_checklist"]["clopidogrel_last_dose"] is None

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_medication_checklist(self):
        """Test updating patient medication checklist"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with initial medication checklist
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateMC_{timestamp}",
            "age": 65,
            "gender": "Male",
            "contact": "555-8888",
            "mrn": f"TEST_UMC_{timestamp}",
            "medication_checklist": {
                "beta_blocker": False,
                "ace_inhibitor": False,
                "anticoagulation": False,
                "clopidogrel_ticagrelor": False,
                "clopidogrel_last_dose": None
            },
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update medication checklist
        update_payload = {
            "medication_checklist": {
                "beta_blocker": True,
                "ace_inhibitor": True,
                "anticoagulation": True,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": "2026-01-20"
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["medication_checklist"]["beta_blocker"] == True
        assert updated_patient["medication_checklist"]["ace_inhibitor"] == True
        assert updated_patient["medication_checklist"]["anticoagulation"] == True
        assert updated_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert updated_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-20"

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medication_checklist"]["beta_blocker"] == True
        assert fetched_patient["medication_checklist"]["ace_inhibitor"] == True
        assert fetched_patient["medication_checklist"]["anticoagulation"] == True
        assert fetched_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert fetched_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-20"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_clopidogrel_without_last_dose(self):
        """Test clopidogrel_ticagrelor can be true without last dose date"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_ClopNoDate_{timestamp}",
            "age": 55,
            "gender": "Female",
            "contact": "555-9999",
            "mrn": f"TEST_CND_{timestamp}",
            "medication_checklist": {
                "beta_blocker": False,
                "ace_inhibitor": False,
                "anticoagulation": False,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": None
            },
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify clopidogrel is true but last_dose is null
        assert created_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert created_patient["medication_checklist"]["clopidogrel_last_dose"] is None

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestCombinedIteration3Features:
    """Test creating/updating patient with all iteration 3 features combined"""

    def test_create_patient_with_all_iteration3_features(self):
        """Test creating patient with body measurements, room_sao2, and medication_checklist"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_AllFeatures_{timestamp}",
            "age": 58,
            "gender": "Male",
            "contact": "555-0000",
            "mrn": f"TEST_ALL_{timestamp}",
            "height_feet": 5,
            "height_inches": 9,
            "weight_kg": 80.0,
            "bsa": 1.98,
            "gfr": 82.3,
            "room_sao2": "96",
            "medication_checklist": {
                "beta_blocker": True,
                "ace_inhibitor": False,
                "anticoagulation": True,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": "2026-01-18"
            },
            "blood_work": {
                "blood_urea": "30",
                "serum_creatinine": "1.4",
                "hb": "14.0",
                "hba1c": "6.5",
                "homocysteine": "12",
                "ldl": "120"
            },
            "medical_history": {
                "hypertension": True,
                "diabetes": True,
                "smoking": False,
                "stroke": False,
                "pci": False,
                "rib_fracture": False,
                "renal_failure": False
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify all iteration 3 fields
        assert created_patient["height_feet"] == 5
        assert created_patient["height_inches"] == 9
        assert created_patient["weight_kg"] == 80.0
        assert created_patient["bsa"] == 1.98
        assert created_patient["gfr"] == 82.3
        assert created_patient["room_sao2"] == "96"
        assert created_patient["medication_checklist"]["beta_blocker"] == True
        assert created_patient["medication_checklist"]["anticoagulation"] == True
        assert created_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert created_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-18"
        
        # Verify previous iteration fields still work
        assert created_patient["blood_work"]["serum_creatinine"] == "1.4"
        assert created_patient["medical_history"]["hypertension"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["height_feet"] == 5
        assert fetched_patient["weight_kg"] == 80.0
        assert fetched_patient["bsa"] == 1.98
        assert fetched_patient["gfr"] == 82.3
        assert fetched_patient["room_sao2"] == "96"
        assert fetched_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-18"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_all_iteration3_features_simultaneously(self):
        """Test updating all iteration 3 features in single request"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with minimal data
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateAll_{timestamp}",
            "age": 62,
            "gender": "Female",
            "contact": "555-1212",
            "mrn": f"TEST_UA_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update all iteration 3 fields
        update_payload = {
            "height_feet": 5,
            "height_inches": 4,
            "weight_kg": 65.0,
            "bsa": 1.72,
            "gfr": 88.0,
            "room_sao2": "99",
            "medication_checklist": {
                "beta_blocker": True,
                "ace_inhibitor": True,
                "anticoagulation": False,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": "2026-01-22"
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        
        # Verify all updates
        assert updated_patient["height_feet"] == 5
        assert updated_patient["height_inches"] == 4
        assert updated_patient["weight_kg"] == 65.0
        assert updated_patient["bsa"] == 1.72
        assert updated_patient["gfr"] == 88.0
        assert updated_patient["room_sao2"] == "99"
        assert updated_patient["medication_checklist"]["beta_blocker"] == True
        assert updated_patient["medication_checklist"]["ace_inhibitor"] == True
        assert updated_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        assert updated_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-22"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["height_feet"] == 5
        assert fetched_patient["weight_kg"] == 65.0
        assert fetched_patient["bsa"] == 1.72
        assert fetched_patient["gfr"] == 88.0
        assert fetched_patient["room_sao2"] == "99"
        assert fetched_patient["medication_checklist"]["clopidogrel_last_dose"] == "2026-01-22"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")
