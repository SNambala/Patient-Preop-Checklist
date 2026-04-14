"""
Backend API Tests for Medical History Checklist and Blood Work Features
Tests: Create/Update patient with medical_history and blood_work fields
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


class TestMedicalHistoryChecklist:
    """Medical history checklist tests"""

    def test_create_patient_with_medical_history(self):
        """Test creating a patient with medical history checklist"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_MedHistory_{timestamp}",
            "age": 55,
            "gender": "Male",
            "contact": "555-1111",
            "mrn": f"TEST_MH_{timestamp}",
            "medical_history": {
                "hypertension": True,
                "diabetes": True,
                "smoking": False,
                "stroke": False,
                "pci": True,
                "rib_fracture": False,
                "renal_failure": False
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify medical_history field
        assert "medical_history" in created_patient
        assert created_patient["medical_history"]["hypertension"] == True
        assert created_patient["medical_history"]["diabetes"] == True
        assert created_patient["medical_history"]["smoking"] == False
        assert created_patient["medical_history"]["pci"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medical_history"]["hypertension"] == True
        assert fetched_patient["medical_history"]["diabetes"] == True
        assert fetched_patient["medical_history"]["pci"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_default_medical_history(self):
        """Test creating patient without medical_history uses defaults (all false)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_DefaultMH_{timestamp}",
            "age": 40,
            "gender": "Female",
            "contact": "555-2222",
            "mrn": f"TEST_DMH_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify default medical_history (all false)
        assert "medical_history" in created_patient
        assert created_patient["medical_history"]["hypertension"] == False
        assert created_patient["medical_history"]["diabetes"] == False
        assert created_patient["medical_history"]["smoking"] == False
        assert created_patient["medical_history"]["stroke"] == False
        assert created_patient["medical_history"]["pci"] == False
        assert created_patient["medical_history"]["rib_fracture"] == False
        assert created_patient["medical_history"]["renal_failure"] == False

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_medical_history(self):
        """Test updating patient medical history"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with initial medical history
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateMH_{timestamp}",
            "age": 60,
            "gender": "Male",
            "contact": "555-3333",
            "mrn": f"TEST_UMH_{timestamp}",
            "medical_history": {
                "hypertension": False,
                "diabetes": False,
                "smoking": True,
                "stroke": False,
                "pci": False,
                "rib_fracture": False,
                "renal_failure": False
            },
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update medical history
        update_payload = {
            "medical_history": {
                "hypertension": True,
                "diabetes": True,
                "smoking": True,
                "stroke": True,
                "pci": False,
                "rib_fracture": False,
                "renal_failure": True
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["medical_history"]["hypertension"] == True
        assert updated_patient["medical_history"]["diabetes"] == True
        assert updated_patient["medical_history"]["stroke"] == True
        assert updated_patient["medical_history"]["renal_failure"] == True

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medical_history"]["hypertension"] == True
        assert fetched_patient["medical_history"]["diabetes"] == True
        assert fetched_patient["medical_history"]["stroke"] == True
        assert fetched_patient["medical_history"]["renal_failure"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestBloodWork:
    """Blood work parameters tests"""

    def test_create_patient_with_blood_work(self):
        """Test creating a patient with blood work parameters"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_BloodWork_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-4444",
            "mrn": f"TEST_BW_{timestamp}",
            "blood_work": {
                "blood_urea": "25",
                "serum_creatinine": "1.2",
                "hb": "14.5",
                "hba1c": "5.7",
                "homocysteine": "10",
                "ldl": "100"
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify blood_work field
        assert "blood_work" in created_patient
        assert created_patient["blood_work"]["blood_urea"] == "25"
        assert created_patient["blood_work"]["serum_creatinine"] == "1.2"
        assert created_patient["blood_work"]["hb"] == "14.5"
        assert created_patient["blood_work"]["hba1c"] == "5.7"
        assert created_patient["blood_work"]["homocysteine"] == "10"
        assert created_patient["blood_work"]["ldl"] == "100"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["blood_work"]["blood_urea"] == "25"
        assert fetched_patient["blood_work"]["serum_creatinine"] == "1.2"
        assert fetched_patient["blood_work"]["hb"] == "14.5"
        assert fetched_patient["blood_work"]["hba1c"] == "5.7"
        assert fetched_patient["blood_work"]["homocysteine"] == "10"
        assert fetched_patient["blood_work"]["ldl"] == "100"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_default_blood_work(self):
        """Test creating patient without blood_work uses defaults (empty strings)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_DefaultBW_{timestamp}",
            "age": 45,
            "gender": "Male",
            "contact": "555-5555",
            "mrn": f"TEST_DBW_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify default blood_work (all empty strings)
        assert "blood_work" in created_patient
        assert created_patient["blood_work"]["blood_urea"] == ""
        assert created_patient["blood_work"]["serum_creatinine"] == ""
        assert created_patient["blood_work"]["hb"] == ""
        assert created_patient["blood_work"]["hba1c"] == ""
        assert created_patient["blood_work"]["homocysteine"] == ""
        assert created_patient["blood_work"]["ldl"] == ""

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_blood_work(self):
        """Test updating patient blood work"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with initial blood work
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateBW_{timestamp}",
            "age": 55,
            "gender": "Female",
            "contact": "555-6666",
            "mrn": f"TEST_UBW_{timestamp}",
            "blood_work": {
                "blood_urea": "20",
                "serum_creatinine": "1.0",
                "hb": "13.0",
                "hba1c": "5.5",
                "homocysteine": "8",
                "ldl": "90"
            },
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update blood work
        update_payload = {
            "blood_work": {
                "blood_urea": "30",
                "serum_creatinine": "1.5",
                "hb": "15.0",
                "hba1c": "6.0",
                "homocysteine": "12",
                "ldl": "110"
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["blood_work"]["blood_urea"] == "30"
        assert updated_patient["blood_work"]["serum_creatinine"] == "1.5"
        assert updated_patient["blood_work"]["hb"] == "15.0"
        assert updated_patient["blood_work"]["hba1c"] == "6.0"
        assert updated_patient["blood_work"]["homocysteine"] == "12"
        assert updated_patient["blood_work"]["ldl"] == "110"

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["blood_work"]["blood_urea"] == "30"
        assert fetched_patient["blood_work"]["serum_creatinine"] == "1.5"
        assert fetched_patient["blood_work"]["hb"] == "15.0"
        assert fetched_patient["blood_work"]["hba1c"] == "6.0"
        assert fetched_patient["blood_work"]["homocysteine"] == "12"
        assert fetched_patient["blood_work"]["ldl"] == "110"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestCombinedMedicalFeatures:
    """Test creating/updating patient with both medical history and blood work"""

    def test_create_patient_with_both_features(self):
        """Test creating patient with both medical_history and blood_work"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_Combined_{timestamp}",
            "age": 65,
            "gender": "Male",
            "contact": "555-7777",
            "mrn": f"TEST_CMB_{timestamp}",
            "medical_history": {
                "hypertension": True,
                "diabetes": True,
                "smoking": False,
                "stroke": True,
                "pci": False,
                "rib_fracture": False,
                "renal_failure": True
            },
            "blood_work": {
                "blood_urea": "35",
                "serum_creatinine": "1.8",
                "hb": "12.5",
                "hba1c": "7.2",
                "homocysteine": "15",
                "ldl": "130"
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify both fields
        assert created_patient["medical_history"]["hypertension"] == True
        assert created_patient["medical_history"]["diabetes"] == True
        assert created_patient["medical_history"]["stroke"] == True
        assert created_patient["medical_history"]["renal_failure"] == True
        assert created_patient["blood_work"]["blood_urea"] == "35"
        assert created_patient["blood_work"]["serum_creatinine"] == "1.8"
        assert created_patient["blood_work"]["hba1c"] == "7.2"
        assert created_patient["blood_work"]["ldl"] == "130"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medical_history"]["hypertension"] == True
        assert fetched_patient["medical_history"]["diabetes"] == True
        assert fetched_patient["blood_work"]["blood_urea"] == "35"
        assert fetched_patient["blood_work"]["hba1c"] == "7.2"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_both_features_simultaneously(self):
        """Test updating both medical_history and blood_work in single request"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateBoth_{timestamp}",
            "age": 70,
            "gender": "Female",
            "contact": "555-8888",
            "mrn": f"TEST_UB_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update both fields
        update_payload = {
            "medical_history": {
                "hypertension": True,
                "diabetes": False,
                "smoking": True,
                "stroke": False,
                "pci": True,
                "rib_fracture": True,
                "renal_failure": False
            },
            "blood_work": {
                "blood_urea": "28",
                "serum_creatinine": "1.3",
                "hb": "14.0",
                "hba1c": "5.9",
                "homocysteine": "11",
                "ldl": "105"
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        
        # Verify both updates
        assert updated_patient["medical_history"]["hypertension"] == True
        assert updated_patient["medical_history"]["smoking"] == True
        assert updated_patient["medical_history"]["pci"] == True
        assert updated_patient["medical_history"]["rib_fracture"] == True
        assert updated_patient["blood_work"]["blood_urea"] == "28"
        assert updated_patient["blood_work"]["serum_creatinine"] == "1.3"
        assert updated_patient["blood_work"]["hb"] == "14.0"
        assert updated_patient["blood_work"]["homocysteine"] == "11"

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["medical_history"]["hypertension"] == True
        assert fetched_patient["medical_history"]["pci"] == True
        assert fetched_patient["blood_work"]["blood_urea"] == "28"
        assert fetched_patient["blood_work"]["hb"] == "14.0"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")
