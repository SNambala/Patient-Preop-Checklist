import React, { useState, useEffect } from 'react';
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
  Modal,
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

const MEDICATION_OPTIONS = [
  { key: 'beta_blocker', label: 'Beta Blocker' },
  { key: 'ace_inhibitor', label: 'ACE Inhibitor' },
  { key: 'anticoagulation', label: 'Anticoagulation' },
  { key: 'clopidogrel_ticagrelor', label: 'Clopidogrel / Ticagrelor' },
];

const BLOOD_WORK_FIELDS = [
  { key: 'blood_urea', label: 'Blood Urea', placeholder: 'mg/dL' },
  { key: 'serum_creatinine', label: 'Serum Creatinine', placeholder: 'mg/dL' },
  { key: 'hb', label: 'Hb (Hemoglobin)', placeholder: 'g/dL' },
  { key: 'hba1c', label: 'HbA1C', placeholder: '%' },
  { key: 'homocysteine', label: 'Homocysteine', placeholder: 'µmol/L' },
  { key: 'ldl', label: 'LDL', placeholder: 'mg/dL' },
];

// Cockcroft-Gault GFR = ((140 - age) * weight) / (72 * creatinine) * 0.85 if female
function calculateGFR(age: number, weightKg: number, creatinine: number, isFemale: boolean): number {
  if (!age || !weightKg || !creatinine || creatinine <= 0) return 0;
  let gfr = ((140 - age) * weightKg) / (72 * creatinine);
  if (isFemale) gfr *= 0.85;
  return Math.round(gfr * 10) / 10;
}

// DuBois BSA = 0.007184 × H(cm)^0.725 × W(kg)^0.425
function calculateBSA(heightCm: number, weightKg: number): number {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return 0;
  return Math.round(0.007184 * Math.pow(heightCm, 0.725) * Math.pow(weightKg, 0.425) * 100) / 100;
}

function feetInchesToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54;
}

function generateDateOptions() {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export default function AddPatientScreen() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [mrn, setMrn] = useState('');

  // Body measurements
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [bsa, setBsa] = useState<number>(0);
  const [gfr, setGfr] = useState<number>(0);

  // Vitals
  const [bloodPressure, setBloodPressure] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [temperature, setTemperature] = useState('');
  const [roomSao2, setRoomSao2] = useState('');

  // Medical History Checklist
  const [medicalHistory, setMedicalHistory] = useState<Record<string, boolean>>({
    hypertension: false, diabetes: false, smoking: false, stroke: false,
    pci: false, rib_fracture: false, renal_failure: false,
  });
  const [previousSurgeries, setPreviousSurgeries] = useState('');
  const [allergies, setAllergies] = useState('');

  // Medication Checklist
  const [medChecklist, setMedChecklist] = useState<Record<string, boolean>>({
    beta_blocker: false, ace_inhibitor: false, anticoagulation: false, clopidogrel_ticagrelor: false,
  });
  const [clopidogrelLastDose, setClopidogrelLastDose] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Blood Work
  const [bloodWork, setBloodWork] = useState<Record<string, string>>({
    blood_urea: '', serum_creatinine: '', hb: '', hba1c: '', homocysteine: '', ldl: '',
  });

  // Surgery Info
  const [surgeryDate, setSurgeryDate] = useState('');
  const [procedureType, setProcedureType] = useState('');
  const [surgeonName, setSurgeonName] = useState('');
  const [notes, setNotes] = useState('');

  // Auto-calculate BSA
  useEffect(() => {
    const ft = parseInt(heightFeet) || 0;
    const inch = parseInt(heightInches) || 0;
    const wt = parseFloat(weightKg) || 0;
    const cm = feetInchesToCm(ft, inch);
    setBsa(calculateBSA(cm, wt));
  }, [heightFeet, heightInches, weightKg]);

  // Auto-calculate GFR
  useEffect(() => {
    const ageNum = parseInt(age) || 0;
    const wt = parseFloat(weightKg) || 0;
    const cr = parseFloat(bloodWork.serum_creatinine) || 0;
    const isFemale = gender === 'Female';
    setGfr(calculateGFR(ageNum, wt, cr, isFemale));
  }, [age, weightKg, bloodWork.serum_creatinine, gender]);

  const toggleCondition = (key: string) => {
    setMedicalHistory((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleMedication = (key: string) => {
    setMedChecklist((prev) => {
      const newVal = !prev[key];
      if (key === 'clopidogrel_ticagrelor' && newVal) {
        setShowDatePicker(true);
      }
      if (key === 'clopidogrel_ticagrelor' && !newVal) {
        setClopidogrelLastDose('');
      }
      return { ...prev, [key]: newVal };
    });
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
          name, age: parseInt(age), gender, contact, email, mrn,
          height_feet: parseInt(heightFeet) || null,
          height_inches: parseInt(heightInches) || null,
          weight_kg: parseFloat(weightKg) || null,
          bsa: bsa || null,
          gfr: gfr || null,
          medical_history: medicalHistory,
          previous_surgeries: previousSurgeries,
          allergies,
          medication_checklist: {
            ...medChecklist,
            clopidogrel_last_dose: clopidogrelLastDose || null,
          },
          medications: [],
          blood_pressure: bloodPressure,
          heart_rate: heartRate,
          temperature,
          room_sao2: roomSao2,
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
      Alert.alert('Success', 'Patient added successfully', [{ text: 'OK', onPress: resetForm }]);
    } catch (error) {
      Alert.alert('Error', 'Failed to add patient');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName(''); setAge(''); setGender('Male'); setContact(''); setEmail(''); setMrn('');
    setHeightFeet(''); setHeightInches(''); setWeightKg('');
    setMedicalHistory({ hypertension: false, diabetes: false, smoking: false, stroke: false, pci: false, rib_fracture: false, renal_failure: false });
    setPreviousSurgeries(''); setAllergies('');
    setMedChecklist({ beta_blocker: false, ace_inhibitor: false, anticoagulation: false, clopidogrel_ticagrelor: false });
    setClopidogrelLastDose('');
    setBloodWork({ blood_urea: '', serum_creatinine: '', hb: '', hba1c: '', homocysteine: '', ldl: '' });
    setBloodPressure(''); setHeartRate(''); setTemperature(''); setRoomSao2('');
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
              <View style={styles.chipRow}>
                {['Male', 'Female', 'Other'].map((g) => (
                  <TouchableOpacity key={g} style={[styles.chip, gender === g && styles.chipActive]} onPress={() => setGender(g)}>
                    <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.label}>Contact *</Text>
          <TextInput testID="input-contact" style={styles.input} value={contact} onChangeText={setContact} placeholder="Phone number" keyboardType="phone-pad" />
          <Text style={styles.label}>Email</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" />
          <Text style={styles.label}>MRN *</Text>
          <TextInput testID="input-mrn" style={styles.input} value={mrn} onChangeText={setMrn} placeholder="Medical Record Number" />
        </View>

        {/* Body Measurements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="body" size={20} color="#007AFF" />  Body Measurements
          </Text>
          <View style={styles.row}>
            <View style={{ width: '30%' }}>
              <Text style={styles.label}>Height (ft)</Text>
              <TextInput testID="input-height-feet" style={styles.input} value={heightFeet} onChangeText={setHeightFeet} placeholder="5" keyboardType="numeric" />
            </View>
            <View style={{ width: '30%' }}>
              <Text style={styles.label}>Height (in)</Text>
              <TextInput testID="input-height-inches" style={styles.input} value={heightInches} onChangeText={setHeightInches} placeholder="8" keyboardType="numeric" />
            </View>
            <View style={{ width: '35%' }}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput testID="input-weight" style={styles.input} value={weightKg} onChangeText={setWeightKg} placeholder="70" keyboardType="decimal-pad" />
            </View>
          </View>

          <View style={styles.calcRow}>
            <View style={styles.calcCard}>
              <Text style={styles.calcLabel}>BSA</Text>
              <Text style={styles.calcValue}>{bsa > 0 ? `${bsa} m²` : '--'}</Text>
            </View>
            <View style={styles.calcCard}>
              <Text style={styles.calcLabel}>GFR</Text>
              <Text style={styles.calcValue}>{gfr > 0 ? `${gfr} mL/min` : '--'}</Text>
              <Text style={styles.calcHint}>Auto from Cr, Age, Wt</Text>
            </View>
          </View>
        </View>

        {/* Medical History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="clipboard" size={20} color="#007AFF" />  Medical History
          </Text>
          <View style={styles.checklistGrid}>
            {MEDICAL_CONDITIONS.map((condition) => (
              <TouchableOpacity
                key={condition.key}
                testID={`checklist-${condition.key}`}
                style={styles.checklistItem}
                onPress={() => toggleCondition(condition.key)}
                activeOpacity={0.7}
              >
                <View style={[styles.checkbox, medicalHistory[condition.key] ? styles.checkboxRed : styles.checkboxGrey]}>
                  {medicalHistory[condition.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                </View>
                <Text style={[styles.checklistLabel, !medicalHistory[condition.key] && styles.checklistLabelGrey]}>
                  {condition.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 16 }]}>Previous Surgeries</Text>
          <TextInput style={[styles.input, styles.textArea]} value={previousSurgeries} onChangeText={setPreviousSurgeries} placeholder="List previous surgeries" multiline />
          <Text style={styles.label}>Allergies</Text>
          <TextInput style={[styles.input, styles.textArea]} value={allergies} onChangeText={setAllergies} placeholder="Drug / food allergies" multiline />
        </View>

        {/* Current Medication */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="medkit" size={20} color="#007AFF" />  Current Medication
          </Text>
          {MEDICATION_OPTIONS.map((med) => (
            <View key={med.key}>
              <TouchableOpacity
                testID={`med-${med.key}`}
                style={styles.medCheckRow}
                onPress={() => toggleMedication(med.key)}
                activeOpacity={0.7}
              >
                <View style={[styles.checkbox, medChecklist[med.key] ? styles.checkboxRed : styles.checkboxGrey]}>
                  {medChecklist[med.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                </View>
                <Text style={[styles.medCheckLabel, !medChecklist[med.key] && styles.checklistLabelGrey]}>
                  {med.label}
                </Text>
              </TouchableOpacity>
              {med.key === 'clopidogrel_ticagrelor' && medChecklist.clopidogrel_ticagrelor && (
                <TouchableOpacity
                  testID="clopidogrel-date-picker"
                  style={styles.datePickerBtn}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons name="calendar" size={18} color="#007AFF" />
                  <Text style={styles.datePickerText}>
                    {clopidogrelLastDose ? `Last dose: ${clopidogrelLastDose}` : 'Select last dose date'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="pulse" size={20} color="#007AFF" />  Vital Signs
          </Text>
          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Blood Pressure</Text>
              <TextInput style={styles.input} value={bloodPressure} onChangeText={setBloodPressure} placeholder="120/80" />
            </View>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Heart Rate</Text>
              <TextInput style={styles.input} value={heartRate} onChangeText={setHeartRate} placeholder="72 bpm" />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Temperature</Text>
              <TextInput style={styles.input} value={temperature} onChangeText={setTemperature} placeholder="98.6°F" />
            </View>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Room Air SaO2</Text>
              <TextInput testID="input-sao2" style={styles.input} value={roomSao2} onChangeText={setRoomSao2} placeholder="98%" keyboardType="decimal-pad" />
            </View>
          </View>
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
          {gfr > 0 && (
            <View style={styles.gfrAutoCard}>
              <Ionicons name="calculator" size={18} color="#007AFF" />
              <Text style={styles.gfrAutoText}>Auto-calculated GFR: <Text style={styles.gfrAutoValue}>{gfr} mL/min</Text></Text>
            </View>
          )}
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
          <TextInput style={[styles.input, styles.textArea]} value={notes} onChangeText={setNotes} placeholder="Any additional information" multiline />
        </View>

        <TouchableOpacity testID="submit-patient-btn" style={[styles.submitButton, loading && styles.buttonDisabled]} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.submitButtonText}>{loading ? 'Adding Patient...' : 'Add Patient'}</Text>
        </TouchableOpacity>

        {/* Date Picker Modal */}
        <Modal visible={showDatePicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Last Dose Date</Text>
              <ScrollView style={styles.dateList}>
                {generateDateOptions().map((date) => (
                  <TouchableOpacity
                    key={date}
                    style={[styles.dateOption, clopidogrelLastDose === date && styles.dateOptionActive]}
                    onPress={() => { setClopidogrelLastDose(date); setShowDatePicker(false); }}
                  >
                    <Text style={[styles.dateOptionText, clopidogrelLastDose === date && styles.dateOptionTextActive]}>
                      {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowDatePicker(false)}>
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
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
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: '#F5F5F5', borderRadius: 8, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#E0E0E0' },
  textArea: { height: 70, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  halfWidth: { flex: 1 },
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E0E0E0', backgroundColor: '#F5F5F5' },
  chipActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  chipText: { fontSize: 14, color: '#666' },
  chipTextActive: { color: '#FFF', fontWeight: '600' },

  // Body Measurements
  calcRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  calcCard: { flex: 1, backgroundColor: '#F0F7FF', borderRadius: 10, padding: 14, alignItems: 'center' },
  calcLabel: { fontSize: 12, fontWeight: '600', color: '#007AFF', marginBottom: 4 },
  calcValue: { fontSize: 20, fontWeight: '700', color: '#333' },
  calcHint: { fontSize: 10, color: '#999', marginTop: 2 },

  // Medical History - Two Column Grid
  checklistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  checklistItem: { flexDirection: 'row', alignItems: 'center', width: '48%', paddingVertical: 8 },
  checkbox: { width: 22, height: 22, borderRadius: 5, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  checkboxRed: { backgroundColor: '#E53935', borderWidth: 0 },
  checkboxGrey: { backgroundColor: '#E0E0E0', borderWidth: 0 },
  checklistLabel: { fontSize: 14, color: '#333', fontWeight: '500' },
  checklistLabelGrey: { color: '#AAA' },

  // Medication Checklist
  medCheckRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  medCheckLabel: { fontSize: 15, color: '#333', fontWeight: '500' },
  datePickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F7FF', padding: 12, borderRadius: 8, marginLeft: 30, marginBottom: 8, gap: 8 },
  datePickerText: { fontSize: 14, color: '#007AFF', fontWeight: '500' },

  // Blood Work
  mandatoryBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF0F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginBottom: 8, gap: 6 },
  mandatoryText: { fontSize: 13, color: '#FF6B6B', fontWeight: '600' },
  gfrAutoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F7FF', padding: 12, borderRadius: 8, marginTop: 12, gap: 8 },
  gfrAutoText: { fontSize: 14, color: '#333' },
  gfrAutoValue: { fontWeight: '700', color: '#007AFF' },

  submitButton: { backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center', marginVertical: 24 },
  buttonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '60%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 16, textAlign: 'center' },
  dateList: { maxHeight: 300 },
  dateOption: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', borderRadius: 8 },
  dateOptionActive: { backgroundColor: '#007AFF' },
  dateOptionText: { fontSize: 16, color: '#333' },
  dateOptionTextActive: { color: '#FFF', fontWeight: '600' },
  modalCloseBtn: { marginTop: 12, padding: 14, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 12 },
  modalCloseText: { fontSize: 16, color: '#666', fontWeight: '600' },
});
