# Pre-Surgery Patient Data App - PRD

## Overview
Mobile-first application for medical staff to manage pre-surgery patient data including medical history, medications, allergies, vital signs, pre-operative tests, consent forms, and surgery scheduling.

## Users
- **Primary**: Medical staff (doctors, nurses)
- **Auth**: Simple email/password login

## Core Features
1. **Authentication**: Email/password registration and login
2. **Patient List**: Search by name/MRN, filter by status (pending/cleared/completed), pull-to-refresh
3. **Patient Detail**: View complete patient profile with contact info, medical history, vital signs, surgery info
4. **Edit Patient**: Edit vital signs, status, notes inline from detail screen
5. **Add Patient**: Comprehensive form with basic info, medical history, vitals, surgery scheduling
6. **Document Upload**: Attach base64-encoded documents (consent forms, test results)
7. **Profile**: View staff info, logout

## Tech Stack
- **Frontend**: Expo (React Native), expo-router file-based routing
- **Backend**: FastAPI, MongoDB (Motor async driver)
- **Auth**: bcrypt password hashing, AsyncStorage session

## API Endpoints
- POST /api/auth/register, /api/auth/login
- GET/POST /api/patients
- GET /api/patients/search?query=, /api/patients/filter/{status}
- GET/PUT/DELETE /api/patients/{id}
- POST /api/patients/{id}/documents

## Navigation
- Tab navigation: Patients | Add Patient | Profile
- Stack navigation: Patient List → Patient Detail (with back)

## Data Model (Patient)
- Basic: name, age, gender, contact, email, mrn
- Medical: previous_surgeries, chronic_conditions, allergies, medications
- Vitals: blood_pressure, heart_rate, temperature, blood_work_notes, imaging_notes
- Surgery: surgery_date, procedure_type, surgeon_name
- Meta: status, notes, documents[], created_at, updated_at
