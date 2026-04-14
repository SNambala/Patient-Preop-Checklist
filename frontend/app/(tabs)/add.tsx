import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const MEDICAL_CONDITIONS = [
  { key: 'hypertension', label: 'Hypertension' },
  { key: 'diabetes', label: 'Diabetes' },
  { key: 'smoking', label: 'Smoking' },
  { key: 'stroke', label: 'Stroke' },
  { key: 'pci', label: 'PCI' },
  { key: 'rib_fracture', label: 'Rib Fracture' },
  { key: 'renal_failure', label: 'Renal Failure' },
];

const BLOOD_WORK_FIELDS = [
  { key: 'blood_urea', label: 'Blood Urea', placeholder: 'mg/dL' },
  { key: 'serum_creatinine', label: 'Serum Creatinine', placeholder: 'mg/dL' },
  { key: 'hb', label: 'Hb (Hemoglobin)', placeholder: 'g/dL' },
  { key: 'hba1c', label: 'HbA1C', placeholder: '%' },
  { key: 'homocysteine', label: 'Homocysteine', placeholder: 'µmol/L' },
  { key: 'ldl', label: 'LDL', placeholder: 'mg/dL' },
];

export default function AddPatientScreen() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [mrn, setMrn] = useState('');

  // Medical History Checklist
  const [medicalHistory, setMedicalHistory] = useState<Record<string, boolean>>({
    hypertension: false,
    diabetes: false,
    smoking: false,
    stroke: false,
    pci: false,
    rib_fracture: false,
    renal_failure: false,
  });
  const [previousSurgeries, setPreviousSurgeries] = useState('');
  const [allergies, setAllergies] = useState('');

  // Blood Work
  const [bloodWork, setBloodWork] = useState<Record<string, string>>({
    blood_urea: '',
    serum_creatinine: '',
    hb: '',
    hba1c: '',
    homocysteine: '',
    ldl: '',
  });

  // Vitals
  const [bloodPressure, setBloodPressure] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [temperature, setTemperature] = useState('');

  // Surgery Info
  const [surgeryDate, setSurgeryDate] = useState('');
  const [procedureType, setProcedureType] = useState('');
  const [surgeonName, setSurgeonName] = useState('');
  const [notes, setNotes] = useState('');

  const toggleCondition = (key: string) => {
    setMedicalHistory((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateBloodWork = (key: string, value: string) => {
    setBloodWork((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!name || !age || !mrn || !contact) {
      Alert.alert('Error', 'Please fill all required fields (Name, Age, MRN, Contact)');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          age: parseInt(age),
          gender,
          contact,
          email,
          mrn,
          medical_history: medicalHistory,
          previous_surgeries: previousSurgeries,
          allergies,
          medications: [],
          blood_pressure: bloodPressure,
          heart_rate: heartRate,
          temperature,
          blood_work: bloodWork,
          imaging_notes: '',
          surgery_date: surgeryDate,
          procedure_type: procedureType,
          surgeon_name: surgeonName,
          notes,
          status: 'pending',
        }),
      });

      if (!response.ok) throw new Error('Failed to create patient');

      Alert.alert('Success', 'Patient added successfully', [
        { text: 'OK', onPress: resetForm },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to add patient');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName(''); setAge(''); setGender('Male'); setContact(''); setEmail(''); setMrn('');
    setMedicalHistory({ hypertension: false, diabetes: false, smoking: false, stroke: false, pci: false, rib_fracture: false, renal_failure: false });
    setPreviousSurgeries(''); setAllergies('');
    setBloodWork({ blood_urea: '', serum_creatinine: '', hb: '', hba1c: '', homocysteine: '', ldl: '' });
    setBloodPressure(''); setHeartRate(''); setTemperature('');
    setSurgeryDate(''); setProcedureType(''); setSurgeonName(''); setNotes('');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Basic Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="person" size={20} color="#007AFF" />  Basic Information
          </Text>
          <Text style={styles.label}>Name *</Text>
          <TextInput testID="input-name" style={styles.input} value={name} onChangeText={setName} placeholder="Full name" />

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Age *</Text>
              <TextInput testID="input-age" style={styles.input} value={age} onChangeText={setAge} placeholder="Age" keyboardType="numeric" />
            </View>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Gender *</Text>
              <View style={styles.genderRow}>
                {['Male', 'Female', 'Other'].map((g) => (
                  <TouchableOpacity
                    key={g}
                    testID={`gender-${g.toLowerCase()}`}
                    style={[styles.genderChip, gender === g && styles.genderChipActive]}
                    onPress={() => setGender(g)}
                  >
                    <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.label}>Contact *</Text>
          <TextInput testID="input-contact" style={styles.input} value={contact} onChangeText={setContact} placeholder="Phone number" keyboardType="phone-pad" />

          <Text style={styles.label}>Email</Text>
          <TextInput testID="input-email" style={styles.input} value={email} onChangeText={setEmail} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.label}>Medical Record Number (MRN) *</Text>
          <TextInput testID="input-mrn" style={styles.input} value={mrn} onChangeText={setMrn} placeholder="MRN" />
        </View>

        {/* Medical History Checklist */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="clipboard" size={20} color="#007AFF" />  Medical History
          </Text>
          <Text style={styles.sectionSubtitle}>Check all that apply:</Text>
          {MEDICAL_CONDITIONS.map((condition) => (
            <TouchableOpacity
              key={condition.key}
              testID={`checklist-${condition.key}`}
              style={styles.checklistRow}
              onPress={() => toggleCondition(condition.key)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, medicalHistory[condition.key] && styles.checkboxChecked]}>
                {medicalHistory[condition.key] && (
                  <Ionicons name="checkmark" size={16} color="#FFF" />
                )}
              </View>
              <Text style={styles.checklistLabel}>{condition.label}</Text>
            </TouchableOpacity>
          ))}

          <Text style={[styles.label, { marginTop: 16 }]}>Previous Surgeries</Text>
          <TextInput style={[styles.input, styles.textArea]} value={previousSurgeries} onChangeText={setPreviousSurgeries} placeholder="List previous surgeries" multiline numberOfLines={3} />

          <Text style={styles.label}>Allergies</Text>
          <TextInput style={[styles.input, styles.textArea]} value={allergies} onChangeText={setAllergies} placeholder="Drug allergies, food allergies, etc." multiline numberOfLines={3} />
        </View>

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="pulse" size={20} color="#007AFF" />  Vital Signs
          </Text>
          <Text style={styles.label}>Blood Pressure</Text>
          <TextInput style={styles.input} value={bloodPressure} onChangeText={setBloodPressure} placeholder="120/80 mmHg" />
          <Text style={styles.label}>Heart Rate</Text>
          <TextInput style={styles.input} value={heartRate} onChangeText={setHeartRate} placeholder="72 bpm" />
          <Text style={styles.label}>Temperature</Text>
          <TextInput style={styles.input} value={temperature} onChangeText={setTemperature} placeholder="98.6°F" />
        </View>

        {/* Blood Work */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="flask" size={20} color="#007AFF" />  Blood Work
          </Text>
          <View style={styles.mandatoryBadge}>
            <Ionicons name="alert-circle" size={14} color="#FF6B6B" />
            <Text style={styles.mandatoryText}>All parameters are mandatory</Text>
          </View>
          {BLOOD_WORK_FIELDS.map((field) => (
            <View key={field.key}>
              <Text style={styles.label}>{field.label} *</Text>
              <TextInput
                testID={`bloodwork-${field.key}`}
                style={styles.input}
                value={bloodWork[field.key]}
                onChangeText={(val) => updateBloodWork(field.key, val)}
                placeholder={field.placeholder}
                keyboardType="decimal-pad"
              />
            </View>
          ))}
        </View>

        {/* Surgery Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="medical" size={20} color="#007AFF" />  Surgery Information
          </Text>
          <Text style={styles.label}>Surgery Date</Text>
          <TextInput style={styles.input} value={surgeryDate} onChangeText={setSurgeryDate} placeholder="YYYY-MM-DD" />
          <Text style={styles.label}>Procedure Type</Text>
          <TextInput style={styles.input} value={procedureType} onChangeText={setProcedureType} placeholder="Type of surgery" />
          <Text style={styles.label}>Surgeon Name</Text>
          <TextInput style={styles.input} value={surgeonName} onChangeText={setSurgeonName} placeholder="Dr. Name" />
          <Text style={styles.label}>Additional Notes</Text>
          <TextInput style={[styles.input, styles.textArea]} value={notes} onChangeText={setNotes} placeholder="Any additional information" multiline numberOfLines={4} />
        </View>

        <TouchableOpacity testID="submit-patient-btn" style={[styles.submitButton, loading && styles.buttonDisabled]} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.submitButtonText}>{loading ? 'Adding Patient...' : 'Add Patient'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  scrollView: { flex: 1 },
  content: { padding: 16 },
  section: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 12 },
  sectionSubtitle: { fontSize: 14, color: '#888', marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: '#F5F5F5', borderRadius: 8, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#E0E0E0' },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfWidth: { width: '48%' },
  genderRow: { flexDirection: 'row', gap: 6 },
  genderChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E0E0E0', backgroundColor: '#F5F5F5' },
  genderChipActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  genderText: { fontSize: 14, color: '#666' },
  genderTextActive: { color: '#FFF', fontWeight: '600' },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#CCC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  checklistLabel: { fontSize: 16, color: '#333' },
  mandatoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 8,
    gap: 6,
  },
  mandatoryText: { fontSize: 13, color: '#FF6B6B', fontWeight: '600' },
  submitButton: { backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center', marginVertical: 24 },
  buttonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
