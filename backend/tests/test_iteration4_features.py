"""
Backend API Tests for Iteration 4 Features
Tests: Investigations (echocardiogram, echo_ef, mr, cxr, ct_scan, pft), Procedure Planned (procedure_description, valve_choice, robotics)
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


class TestInvestigations:
    """Investigations tests: echocardiogram, echo_ef (25-50), mr, cxr, ct_scan, pft"""

    def test_create_patient_with_investigations_all_checked(self):
        """Test creating a patient with all investigations checked"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_InvAll_{timestamp}",
            "age": 55,
            "gender": "Male",
            "contact": "555-1111",
            "mrn": f"TEST_INV_ALL_{timestamp}",
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 40,
                "mr": True,
                "cxr": True,
                "ct_scan": True,
                "pft": True
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify investigations field
        assert "investigations" in created_patient
        assert created_patient["investigations"]["echocardiogram"] == True
        assert created_patient["investigations"]["echo_ef"] == 40
        assert created_patient["investigations"]["mr"] == True
        assert created_patient["investigations"]["cxr"] == True
        assert created_patient["investigations"]["ct_scan"] == True
        assert created_patient["investigations"]["pft"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echocardiogram"] == True
        assert fetched_patient["investigations"]["echo_ef"] == 40
        assert fetched_patient["investigations"]["mr"] == True
        assert fetched_patient["investigations"]["cxr"] == True
        assert fetched_patient["investigations"]["ct_scan"] == True
        assert fetched_patient["investigations"]["pft"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_default_investigations(self):
        """Test creating patient without investigations uses defaults (all false, null EF)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_DefaultInv_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-2222",
            "mrn": f"TEST_DINV_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify default investigations (all false, null EF)
        assert "investigations" in created_patient
        assert created_patient["investigations"]["echocardiogram"] == False
        assert created_patient["investigations"]["echo_ef"] is None
        assert created_patient["investigations"]["mr"] == False
        assert created_patient["investigations"]["cxr"] == False
        assert created_patient["investigations"]["ct_scan"] == False
        assert created_patient["investigations"]["pft"] == False

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_echocardiogram_with_ef_values(self):
        """Test echocardiogram with different EF values (25, 30, 35, 40, 45, 50)"""
        ef_values = [25, 30, 35, 40, 45, 50]
        
        for ef in ef_values:
            timestamp = datetime.now().strftime("%Y%m%d%H%M%S%f")
            create_payload = {
                "name": f"TEST_EF{ef}_{timestamp}",
                "age": 60,
                "gender": "Male",
                "contact": "555-3333",
                "mrn": f"TEST_EF{ef}_{timestamp}",
                "investigations": {
                    "echocardiogram": True,
                    "echo_ef": ef,
                    "mr": False,
                    "cxr": False,
                    "ct_scan": False,
                    "pft": False
                },
                "status": "pending"
            }
            
            create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
            assert create_response.status_code == 200
            created_patient = create_response.json()
            patient_id = created_patient["id"]
            
            # Verify EF value
            assert created_patient["investigations"]["echocardiogram"] == True
            assert created_patient["investigations"]["echo_ef"] == ef
            
            # GET to verify persistence
            get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
            assert get_response.status_code == 200
            fetched_patient = get_response.json()
            assert fetched_patient["investigations"]["echo_ef"] == ef
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_echocardiogram_with_mr(self):
        """Test echocardiogram with MR (Mitral Regurgitation) checkbox"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_EchoMR_{timestamp}",
            "age": 65,
            "gender": "Female",
            "contact": "555-4444",
            "mrn": f"TEST_MR_{timestamp}",
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 35,
                "mr": True,
                "cxr": False,
                "ct_scan": False,
                "pft": False
            },
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify echocardiogram with EF and MR
        assert created_patient["investigations"]["echocardiogram"] == True
        assert created_patient["investigations"]["echo_ef"] == 35
        assert created_patient["investigations"]["mr"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echocardiogram"] == True
        assert fetched_patient["investigations"]["echo_ef"] == 35
        assert fetched_patient["investigations"]["mr"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_investigations(self):
        """Test updating patient investigations"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with default investigations
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateInv_{timestamp}",
            "age": 55,
            "gender": "Male",
            "contact": "555-5555",
            "mrn": f"TEST_UINV_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update investigations
        update_payload = {
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 45,
                "mr": True,
                "cxr": True,
                "ct_scan": False,
                "pft": True
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["investigations"]["echocardiogram"] == True
        assert updated_patient["investigations"]["echo_ef"] == 45
        assert updated_patient["investigations"]["mr"] == True
        assert updated_patient["investigations"]["cxr"] == True
        assert updated_patient["investigations"]["ct_scan"] == False
        assert updated_patient["investigations"]["pft"] == True

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echocardiogram"] == True
        assert fetched_patient["investigations"]["echo_ef"] == 45
        assert fetched_patient["investigations"]["mr"] == True
        assert fetched_patient["investigations"]["cxr"] == True
        assert fetched_patient["investigations"]["pft"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestProcedurePlanned:
    """Procedure Planned tests: procedure_description, valve_choice, robotics"""

    def test_create_patient_with_procedure_planned(self):
        """Test creating a patient with procedure planned"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_ProcPlanned_{timestamp}",
            "age": 70,
            "gender": "Male",
            "contact": "555-6666",
            "mrn": f"TEST_PP_{timestamp}",
            "procedure_planned": {
                "procedure_description": "CABG with Valve Replacement",
                "valve_choice": "Mechanical Valve",
                "robotics": True
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        assert created_patient["name"] == create_payload["name"]
        patient_id = created_patient["id"]

        # Verify procedure_planned field
        assert "procedure_planned" in created_patient
        assert created_patient["procedure_planned"]["procedure_description"] == "CABG with Valve Replacement"
        assert created_patient["procedure_planned"]["valve_choice"] == "Mechanical Valve"
        assert created_patient["procedure_planned"]["robotics"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["procedure_planned"]["procedure_description"] == "CABG with Valve Replacement"
        assert fetched_patient["procedure_planned"]["valve_choice"] == "Mechanical Valve"
        assert fetched_patient["procedure_planned"]["robotics"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_default_procedure_planned(self):
        """Test creating patient without procedure_planned uses defaults (empty strings, false robotics)"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_DefaultPP_{timestamp}",
            "age": 50,
            "gender": "Female",
            "contact": "555-7777",
            "mrn": f"TEST_DPP_{timestamp}",
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify default procedure_planned (empty strings, false robotics)
        assert "procedure_planned" in created_patient
        assert created_patient["procedure_planned"]["procedure_description"] == ""
        assert created_patient["procedure_planned"]["valve_choice"] == ""
        assert created_patient["procedure_planned"]["robotics"] == False

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_patient_procedure_planned(self):
        """Test updating patient procedure planned"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with default procedure planned
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdatePP_{timestamp}",
            "age": 65,
            "gender": "Male",
            "contact": "555-8888",
            "mrn": f"TEST_UPP_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update procedure planned
        update_payload = {
            "procedure_planned": {
                "procedure_description": "Mitral Valve Repair",
                "valve_choice": "Bioprosthetic Valve",
                "robotics": True
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        assert updated_patient["procedure_planned"]["procedure_description"] == "Mitral Valve Repair"
        assert updated_patient["procedure_planned"]["valve_choice"] == "Bioprosthetic Valve"
        assert updated_patient["procedure_planned"]["robotics"] == True

        # GET to verify changes persisted
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["procedure_planned"]["procedure_description"] == "Mitral Valve Repair"
        assert fetched_patient["procedure_planned"]["valve_choice"] == "Bioprosthetic Valve"
        assert fetched_patient["procedure_planned"]["robotics"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_procedure_planned_with_robotics_false(self):
        """Test procedure planned with robotics set to false"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_NoRobotics_{timestamp}",
            "age": 55,
            "gender": "Female",
            "contact": "555-9999",
            "mrn": f"TEST_NR_{timestamp}",
            "procedure_planned": {
                "procedure_description": "Aortic Valve Replacement",
                "valve_choice": "Tissue Valve",
                "robotics": False
            },
            "status": "pending"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify robotics is false
        assert created_patient["procedure_planned"]["procedure_description"] == "Aortic Valve Replacement"
        assert created_patient["procedure_planned"]["valve_choice"] == "Tissue Valve"
        assert created_patient["procedure_planned"]["robotics"] == False

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")


class TestCombinedIteration4Features:
    """Test creating/updating patient with all iteration 4 features combined"""

    def test_create_patient_with_all_iteration4_features(self):
        """Test creating patient with investigations and procedure_planned"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_AllIt4_{timestamp}",
            "age": 58,
            "gender": "Male",
            "contact": "555-0000",
            "mrn": f"TEST_IT4_{timestamp}",
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 40,
                "mr": True,
                "cxr": True,
                "ct_scan": True,
                "pft": False
            },
            "procedure_planned": {
                "procedure_description": "CABG + MVR",
                "valve_choice": "Mechanical",
                "robotics": True
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify all iteration 4 fields
        assert created_patient["investigations"]["echocardiogram"] == True
        assert created_patient["investigations"]["echo_ef"] == 40
        assert created_patient["investigations"]["mr"] == True
        assert created_patient["investigations"]["cxr"] == True
        assert created_patient["investigations"]["ct_scan"] == True
        assert created_patient["investigations"]["pft"] == False
        assert created_patient["procedure_planned"]["procedure_description"] == "CABG + MVR"
        assert created_patient["procedure_planned"]["valve_choice"] == "Mechanical"
        assert created_patient["procedure_planned"]["robotics"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echocardiogram"] == True
        assert fetched_patient["investigations"]["echo_ef"] == 40
        assert fetched_patient["investigations"]["mr"] == True
        assert fetched_patient["procedure_planned"]["procedure_description"] == "CABG + MVR"
        assert fetched_patient["procedure_planned"]["valve_choice"] == "Mechanical"
        assert fetched_patient["procedure_planned"]["robotics"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_update_all_iteration4_features_simultaneously(self):
        """Test updating all iteration 4 features in single request"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        
        # Create patient with minimal data
        create_response = requests.post(f"{BASE_URL}/api/patients", json={
            "name": f"TEST_UpdateAllIt4_{timestamp}",
            "age": 62,
            "gender": "Female",
            "contact": "555-1212",
            "mrn": f"TEST_UIT4_{timestamp}",
            "status": "pending"
        })
        patient_id = create_response.json()["id"]

        # Update all iteration 4 fields
        update_payload = {
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 50,
                "mr": False,
                "cxr": True,
                "ct_scan": True,
                "pft": True
            },
            "procedure_planned": {
                "procedure_description": "Aortic Valve Replacement",
                "valve_choice": "Bioprosthetic",
                "robotics": False
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/patients/{patient_id}", json=update_payload)
        assert update_response.status_code == 200
        updated_patient = update_response.json()
        
        # Verify all updates
        assert updated_patient["investigations"]["echocardiogram"] == True
        assert updated_patient["investigations"]["echo_ef"] == 50
        assert updated_patient["investigations"]["mr"] == False
        assert updated_patient["investigations"]["cxr"] == True
        assert updated_patient["investigations"]["ct_scan"] == True
        assert updated_patient["investigations"]["pft"] == True
        assert updated_patient["procedure_planned"]["procedure_description"] == "Aortic Valve Replacement"
        assert updated_patient["procedure_planned"]["valve_choice"] == "Bioprosthetic"
        assert updated_patient["procedure_planned"]["robotics"] == False

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echocardiogram"] == True
        assert fetched_patient["investigations"]["echo_ef"] == 50
        assert fetched_patient["investigations"]["mr"] == False
        assert fetched_patient["procedure_planned"]["procedure_description"] == "Aortic Valve Replacement"
        assert fetched_patient["procedure_planned"]["valve_choice"] == "Bioprosthetic"
        assert fetched_patient["procedure_planned"]["robotics"] == False

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")

    def test_create_patient_with_all_iterations_combined(self):
        """Test creating patient with iteration 3 + iteration 4 features combined"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        create_payload = {
            "name": f"TEST_AllIterations_{timestamp}",
            "age": 60,
            "gender": "Male",
            "contact": "555-3434",
            "mrn": f"TEST_ALLIT_{timestamp}",
            # Iteration 3: Body measurements, room_sao2, medication_checklist
            "height_feet": 5,
            "height_inches": 10,
            "weight_kg": 80.0,
            "bsa": 1.98,
            "gfr": 82.0,
            "blood_pressure": "130/85",
            "heart_rate": "75 bpm",
            "temperature": "98.6°F",
            "room_sao2": "97",
            "medication_checklist": {
                "beta_blocker": True,
                "ace_inhibitor": True,
                "anticoagulation": False,
                "clopidogrel_ticagrelor": True,
                "clopidogrel_last_dose": "2026-01-20"
            },
            # Iteration 4: Investigations, Procedure Planned
            "investigations": {
                "echocardiogram": True,
                "echo_ef": 35,
                "mr": True,
                "cxr": True,
                "ct_scan": False,
                "pft": True
            },
            "procedure_planned": {
                "procedure_description": "CABG + Mitral Valve Repair",
                "valve_choice": "Mechanical Valve",
                "robotics": True
            },
            "status": "pending"
        }
        
        # Create patient
        create_response = requests.post(f"{BASE_URL}/api/patients", json=create_payload)
        assert create_response.status_code == 200
        created_patient = create_response.json()
        patient_id = created_patient["id"]

        # Verify iteration 3 fields
        assert created_patient["height_feet"] == 5
        assert created_patient["weight_kg"] == 80.0
        assert created_patient["room_sao2"] == "97"
        assert created_patient["medication_checklist"]["clopidogrel_ticagrelor"] == True
        
        # Verify iteration 4 fields
        assert created_patient["investigations"]["echocardiogram"] == True
        assert created_patient["investigations"]["echo_ef"] == 35
        assert created_patient["investigations"]["mr"] == True
        assert created_patient["procedure_planned"]["procedure_description"] == "CABG + Mitral Valve Repair"
        assert created_patient["procedure_planned"]["valve_choice"] == "Mechanical Valve"
        assert created_patient["procedure_planned"]["robotics"] == True

        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/patients/{patient_id}")
        assert get_response.status_code == 200
        fetched_patient = get_response.json()
        assert fetched_patient["investigations"]["echo_ef"] == 35
        assert fetched_patient["procedure_planned"]["robotics"] == True

        # Cleanup
        requests.delete(f"{BASE_URL}/api/patients/{patient_id}")
