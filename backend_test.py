#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Pre-Surgery Patient Data App
Tests all auth and patient management endpoints
"""

import requests
import json
import base64
from datetime import datetime
import uuid

# Backend URL from frontend .env
BACKEND_URL = "https://pre-op-hub.preview.emergentagent.com/api"

# Test credentials from test_credentials.md
TEST_STAFF = {
    "email": "staff@hospital.com",
    "password": "staff123",
    "name": "Dr. Smith",
    "role": "staff"
}

# Test patient data
TEST_PATIENT = {
    "name": "John Doe",
    "age": 45,
    "gender": "Male",
    "contact": "555-1234",
    "email": "john.doe@email.com",
    "mrn": "MRN001",
    "previous_surgeries": "Appendectomy in 2010",
    "chronic_conditions": "Hypertension, Type 2 Diabetes",
    "allergies": "Penicillin, Shellfish",
    "medications": [
        {"name": "Metformin", "dosage": "500mg", "frequency": "Twice daily"},
        {"name": "Lisinopril", "dosage": "10mg", "frequency": "Once daily"}
    ],
    "blood_pressure": "140/90",
    "heart_rate": "72 bpm",
    "temperature": "98.6°F",
    "blood_work_notes": "CBC normal, glucose elevated",
    "imaging_notes": "Chest X-ray clear",
    "surgery_date": "2025-08-15",
    "procedure_type": "Knee Replacement",
    "surgeon_name": "Dr. Johnson",
    "status": "pending",
    "notes": "Patient is anxious about surgery"
}

class BackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        self.test_results = []
        self.created_patient_id = None
        
    def log_result(self, test_name, success, details="", response_data=None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_auth_register(self):
        """Test user registration endpoint"""
        try:
            # First try to register a new user with unique email
            unique_email = f"test_staff_{uuid.uuid4().hex[:8]}@hospital.com"
            test_user = TEST_STAFF.copy()
            test_user["email"] = unique_email
            
            response = self.session.post(f"{BACKEND_URL}/auth/register", json=test_user)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "email" in data and data["email"] == unique_email:
                    self.log_result("Auth Registration", True, f"Successfully registered user with email {unique_email}", data)
                else:
                    self.log_result("Auth Registration", False, f"Invalid response format: {data}")
            else:
                self.log_result("Auth Registration", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Auth Registration", False, f"Exception: {str(e)}")
    
    def test_auth_login(self):
        """Test user login endpoint"""
        try:
            login_data = {
                "email": TEST_STAFF["email"],
                "password": TEST_STAFF["password"]
            }
            
            response = self.session.post(f"{BACKEND_URL}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "email" in data and data["email"] == TEST_STAFF["email"]:
                    self.log_result("Auth Login", True, f"Successfully logged in as {data['name']} ({data['role']})", data)
                else:
                    self.log_result("Auth Login", False, f"Invalid response format: {data}")
            elif response.status_code == 401:
                self.log_result("Auth Login", False, f"Authentication failed - credentials may not exist in database: {response.text}")
            else:
                self.log_result("Auth Login", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Auth Login", False, f"Exception: {str(e)}")
    
    def test_create_patient(self):
        """Test patient creation endpoint"""
        try:
            # Create a unique patient
            patient_data = TEST_PATIENT.copy()
            patient_data["mrn"] = f"MRN{uuid.uuid4().hex[:6].upper()}"
            patient_data["name"] = f"Test Patient {uuid.uuid4().hex[:4]}"
            
            response = self.session.post(f"{BACKEND_URL}/patients", json=patient_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "name" in data and data["name"] == patient_data["name"]:
                    self.created_patient_id = data["id"]
                    self.log_result("Create Patient", True, f"Successfully created patient {data['name']} with ID {data['id']}", data)
                else:
                    self.log_result("Create Patient", False, f"Invalid response format: {data}")
            else:
                self.log_result("Create Patient", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Create Patient", False, f"Exception: {str(e)}")
    
    def test_get_all_patients(self):
        """Test get all patients endpoint"""
        try:
            response = self.session.get(f"{BACKEND_URL}/patients")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Patients", True, f"Successfully retrieved {len(data)} patients", {"count": len(data)})
                else:
                    self.log_result("Get All Patients", False, f"Expected list, got: {type(data)}")
            else:
                self.log_result("Get All Patients", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Get All Patients", False, f"Exception: {str(e)}")
    
    def test_search_patients(self):
        """Test patient search endpoint"""
        try:
            # Search by name
            search_query = "John"
            response = self.session.get(f"{BACKEND_URL}/patients/search?query={search_query}")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Search Patients", True, f"Search for '{search_query}' returned {len(data)} results", {"count": len(data)})
                else:
                    self.log_result("Search Patients", False, f"Expected list, got: {type(data)}")
            else:
                self.log_result("Search Patients", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Search Patients", False, f"Exception: {str(e)}")
    
    def test_filter_patients(self):
        """Test patient filter by status endpoint"""
        try:
            status = "pending"
            response = self.session.get(f"{BACKEND_URL}/patients/filter/{status}")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Filter Patients", True, f"Filter by status '{status}' returned {len(data)} results", {"count": len(data)})
                else:
                    self.log_result("Filter Patients", False, f"Expected list, got: {type(data)}")
            else:
                self.log_result("Filter Patients", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Filter Patients", False, f"Exception: {str(e)}")
    
    def test_get_single_patient(self):
        """Test get single patient endpoint"""
        if not self.created_patient_id:
            self.log_result("Get Single Patient", False, "No patient ID available from create test")
            return
            
        try:
            response = self.session.get(f"{BACKEND_URL}/patients/{self.created_patient_id}")
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["id"] == self.created_patient_id:
                    self.log_result("Get Single Patient", True, f"Successfully retrieved patient {data['name']}", data)
                else:
                    self.log_result("Get Single Patient", False, f"Invalid response format: {data}")
            elif response.status_code == 404:
                self.log_result("Get Single Patient", False, "Patient not found")
            else:
                self.log_result("Get Single Patient", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Get Single Patient", False, f"Exception: {str(e)}")
    
    def test_update_patient(self):
        """Test update patient endpoint"""
        if not self.created_patient_id:
            self.log_result("Update Patient", False, "No patient ID available from create test")
            return
            
        try:
            update_data = {
                "status": "cleared",
                "notes": "Patient cleared for surgery after pre-op assessment"
            }
            
            response = self.session.put(f"{BACKEND_URL}/patients/{self.created_patient_id}", json=update_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["status"] == "cleared":
                    self.log_result("Update Patient", True, f"Successfully updated patient status to 'cleared'", data)
                else:
                    self.log_result("Update Patient", False, f"Update not reflected in response: {data}")
            elif response.status_code == 404:
                self.log_result("Update Patient", False, "Patient not found")
            else:
                self.log_result("Update Patient", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Update Patient", False, f"Exception: {str(e)}")
    
    def test_add_document(self):
        """Test add document to patient endpoint"""
        if not self.created_patient_id:
            self.log_result("Add Document", False, "No patient ID available from create test")
            return
            
        try:
            # Create a simple base64 encoded document
            document_content = "This is a test medical document for patient."
            encoded_content = base64.b64encode(document_content.encode()).decode()
            
            document_data = {
                "type": "test_result",
                "name": "Blood Test Results",
                "data": encoded_content
            }
            
            response = self.session.post(f"{BACKEND_URL}/patients/{self.created_patient_id}/documents", json=document_data)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("Add Document", True, f"Successfully added document: {data['message']}", data)
                else:
                    self.log_result("Add Document", False, f"Unexpected response format: {data}")
            elif response.status_code == 404:
                self.log_result("Add Document", False, "Patient not found")
            else:
                self.log_result("Add Document", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Add Document", False, f"Exception: {str(e)}")
    
    def test_delete_patient(self):
        """Test delete patient endpoint"""
        if not self.created_patient_id:
            self.log_result("Delete Patient", False, "No patient ID available from create test")
            return
            
        try:
            response = self.session.delete(f"{BACKEND_URL}/patients/{self.created_patient_id}")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("Delete Patient", True, f"Successfully deleted patient: {data['message']}", data)
                else:
                    self.log_result("Delete Patient", False, f"Unexpected response format: {data}")
            elif response.status_code == 404:
                self.log_result("Delete Patient", False, "Patient not found")
            else:
                self.log_result("Delete Patient", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Delete Patient", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print(f"🚀 Starting Backend API Tests for Pre-Surgery Patient Data App")
        print(f"📍 Backend URL: {BACKEND_URL}")
        print("=" * 80)
        
        # Test auth endpoints
        print("\n🔐 Testing Authentication Endpoints:")
        self.test_auth_register()
        self.test_auth_login()
        
        # Test patient management endpoints
        print("\n👥 Testing Patient Management Endpoints:")
        self.test_create_patient()
        self.test_get_all_patients()
        self.test_search_patients()
        self.test_filter_patients()
        self.test_get_single_patient()
        self.test_update_patient()
        self.test_add_document()
        self.test_delete_patient()  # Keep this last as it deletes the test patient
        
        # Summary
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY:")
        print("=" * 80)
        
        passed = sum(1 for result in self.test_results if result["success"])
        failed = len(self.test_results) - passed
        
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Success Rate: {(passed/len(self.test_results)*100):.1f}%")
        
        if failed > 0:
            print("\n🔍 Failed Tests:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"   ❌ {result['test']}: {result['details']}")
        
        return self.test_results

if __name__ == "__main__":
    tester = BackendTester()
    results = tester.run_all_tests()