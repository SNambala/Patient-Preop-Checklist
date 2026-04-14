"""
Backend API Tests for Pre-Surgery Patient Data App
Tests: Auth (register, login), Patient CRUD, Search, Filter, Documents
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

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://pre-op-hub.preview.emergentagent.com').rstrip('/')

class TestAuth:
    """Authentication endpoint tests"""

    def test_login_success(self):
        """Test login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "staff@hospital.com",
            "password": "staff123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "email" in data
        assert data["email"] == "staff@hospital.com"
        assert data["name"] == "Dr. Smith"
        assert data["role"] == "staff"

    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "staff@hospital.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        data = response.json()
        assert "detail" in data

    def test_login_nonexistent_user(self):
        """Test login with non-existent user"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@test.com",
            "password": "test123"
        })
        assert response.status_code == 401

    def test_register_new_user(self):
        """Test registering a new user"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": f"TEST_newuser_{timestamp}@test.com",
            "password": "test123",
            "name": "Test User",
            "role": "staff"
        })
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["email"] == f"TEST_newuser_{timestamp}@test.com"
        assert data["name"] == "Test User"

    def test_register_duplicate_email(self):
        """Test registering with existing email"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": "staff@hospital.com",
            "password": "test123",
            "name": "Duplicate User",
            "role": "staff"
        })
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data


class TestPatientCRUD:
    """Patient CRUD tests with Create→GET verification pattern"""

    def test_get_all_patients(self):
        """Test getting all patients"""
        response = requests.get(f"{BASE_URL}/api/patients")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 2  # Should have seed data

    def test_create_patient_and_verify(self):
        """Test creating a patient and verify persistence"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_Patient_{timestamp}",
            "age": 45,
            "gender": "Male",
            "contact": "555-1234",
            "email": f"test_{timestamp}@test.com",
            "mrn": f"TEST_MRN_{timestamp}",
            "previous_surgeries": "None",
            "chronic_conditions": "Diabetes",
            "allergies": "Penicillin",
            "medications": [
                {"name": "Metformin", "dosage": "500mg", "frequency": "Twice daily"}
            ],
            "blood_pressure": "120/80",
            "heart_rate": "72",
            "temperature": "98.6",
            "blood_work_notes": "Normal",
            "imaging_notes": "Clear",
            "surgery_date": "2025-09-01",
            "procedure_type": "Test Procedure",
            "surgeon_name": "Dr. Test",
            "status": "pending",
            "notes": "Test notes"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        assert created_patient["mrn"] == create_payload["mrn"]
        patient_id = created_patient["id"]

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["id"] == patient_id
        assert fetched_patient["name"] == create_payload["name"]
        assert fetched_patient["age"] == create_payload["age"]
        assert fetched_patient["mrn"] == create_payload["mrn"]

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_get_patient_by_id(self):
        """Test getting a specific patient by ID"""
        # First get all patients to get a valid ID
        all_patients = requests.get(f"{BASE_URL}/api/patients").json()
        if len(all_patients) > 0:
            patient_id = all_patients[0]["id"]
            response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
            assert response.status_code == 200
            data = response.json()
            assert data["id"] == patient_id
            assert "name" in data
            assert "mrn" in data

    def test_get_patient_not_found(self):
        """Test getting non-existent patient"""
        response = requests.get(f"{BASE_URL}/api/patients/nonexistent-id-12345")
        assert response.status_code == 404

    def test_update_patient_and_verify(self):
        """Test updating a patient and verify changes"""
        # Create a test patient first
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdatePatient_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-9999",
            "mrn": f"TEST_UPD_{timestamp}",
            "status": "pending",
            "notes": "Original notes"
        })
        patient_id = create_response.json()["id"]

        # Update patient
        update_payload = {
            "status": "cleared",
            "notes": "Updated notes",
            "blood_pressure": "130/85"
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["status"] == "cleared"
        assert updated_patient["notes"] == "Updated notes"

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["status"] == "cleared"
        assert fetched_patient["notes"] == "Updated notes"
        assert fetched_patient["blood_pressure"] == "130/85"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_delete_patient_and_verify(self):
        """Test deleting a patient and verify removal"""
        # Create a test patient
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_DeletePatient_{timestamp}",
            "age": 40,
            "gender": "Male",
            "contact": "555-0000",
            "mrn": f"TEST_DEL_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Delete patient
        delete_response = requests.delete(f"{BASE_URL}/api/patients/{patient_id}")
        assert delete_response.status_code == 200
        data = delete_response.json()
        assert "message" in data

        # GET to verify deletion (should return 404)
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 404


class TestPatientSearch:
    """Patient search and filter tests"""

    def test_search_patients_by_name(self):
        """Test searching patients by name"""
        response = requests.get(f"{BASE_URL}/api/patients/search?query=John")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # If John Doe exists in seed data, should find it
        if len(data) > 0:
            assert any("john" in p["name"].lower() for p in data)

    def test_search_patients_by_mrn(self):
        """Test searching patients by MRN"""
        response = requests.get(f"{BASE_URL}/api/patients/search?query=MRN001")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_filter_patients_by_status_pending(self):
        """Test filtering patients by pending status"""
        response = requests.get(f"{BASE_URL}/api/patients/filter/pending")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # All returned patients should have pending status
        for patient in data:
            assert patient["status"] == "pending"

    def test_filter_patients_by_status_cleared(self):
        """Test filtering patients by cleared status"""
        response = requests.get(f"{BASE_URL}/api/patients/filter/cleared")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for patient in data:
            assert patient["status"] == "cleared"

    def test_filter_patients_by_status_completed(self):
        """Test filtering patients by completed status"""
        response = requests.get(f"{BASE_URL}/api/patients/filter/completed")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestPatientDocuments:
    """Patient document upload tests"""

    def test_add_document_to_patient(self):
        """Test adding a document to a patient"""
        # Create a test patient
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_DocPatient_{timestamp}",
            "age": 35,
            "gender": "Female",
            "contact": "555-7777",
            "mrn": f"TEST_DOC_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Add document
        doc_payload = {
            "type": "consent_form",
            "name": "Surgical Consent Form",
            "data": "base64encodeddata123"
        }
        doc_response = requests.post(f"{BASE_URL}/api/patients/{patient_id}/documents", json=doc_payload)
        assert doc_response.status_code == 200
        data = doc_response.json()
        assert "message" in data

        # Verify document was added
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        patient = get_response.json()
        assert len(patient["documents"]) > 0
        assert patient["documents"][0]["name"] == "Surgical Consent Form"

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_add_document_to_nonexistent_patient(self):
        """Test adding document to non-existent patient"""
        doc_payload = {
            "type": "test_result",
            "name": "Test Document",
            "data": "base64data"
        }
        response = requests.post(f"{BASE_URL}/api/patients/nonexistent-id/documents", json=doc_payload)
        assert response.status_code == 404
