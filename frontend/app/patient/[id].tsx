import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  { key: 'blood_urea', label: 'Blood Urea', unit: 'mg/dL' },
  { key: 'serum_creatinine', label: 'Serum Creatinine', unit: 'mg/dL' },
  { key: 'hb', label: 'Hb (Hemoglobin)', unit: 'g/dL' },
  { key: 'hba1c', label: 'HbA1C', unit: '%' },
  { key: 'homocysteine', label: 'Homocysteine', unit: 'µmol/L' },
  { key: 'ldl', label: 'LDL', unit: 'mg/dL' },
];

function calculateGFR(age: number, weightKg: number, creatinine: number, isFemale: boolean): number {
  if (!age || !weightKg || !creatinine || creatinine <= 0) return 0;
  let gfr = ((140 - age) * weightKg) / (72 * creatinine);
  if (isFemale) gfr *= 0.85;
  return Math.round(gfr * 10) / 10;
}

function calculateBSA(heightCm: number, weightKg: number): number {
  if (!heightCm || !weightKg) return 0;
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

interface Patient {
  id: string; name: string; age: number; gender: string; contact: string; email?: string; mrn: string;
  height_feet?: number; height_inches?: number; weight_kg?: number; bsa?: number; gfr?: number;
  medical_history: Record<string, boolean>;
  previous_surgeries: string; allergies: string;
  medication_checklist: Record<string, any>;
  medications: any[];
  blood_pressure: string; heart_rate: string; temperature: string; room_sao2: string;
  blood_work: Record<string, string>;
  imaging_notes: string; surgery_date?: string; procedure_type: string; surgeon_name: string;
  status: string; notes: string; documents: any[];
}

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editStatus, setEditStatus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editBP, setEditBP] = useState('');
  const [editHR, setEditHR] = useState('');
  const [editTemp, setEditTemp] = useState('');
  const [editSao2, setEditSao2] = useState('');
  const [editMedHistory, setEditMedHistory] = useState<Record<string, boolean>>({});
  const [editBloodWork, setEditBloodWork] = useState<Record<string, string>>({});
  const [editMedChecklist, setEditMedChecklist] = useState<Record<string, any>>({});
  const [editClopLastDose, setEditClopLastDose] = useState('');
  const [editHeightFt, setEditHeightFt] = useState('');
  const [editHeightIn, setEditHeightIn] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => { fetchPatient(); }, [id]);

  const fetchPatient = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`);
      if (!response.ok) throw new Error('Patient not found');
      const data = await response.json();
      setPatient(data);
      setEditStatus(data.status);
      setEditNotes(data.notes || '');
      setEditBP(data.blood_pressure || '');
      setEditHR(data.heart_rate || '');
      setEditTemp(data.temperature || '');
      setEditSao2(data.room_sao2 || '');
      setEditMedHistory(data.medical_history || {});
      setEditBloodWork(data.blood_work || {});
      setEditMedChecklist(data.medication_checklist || {});
      setEditClopLastDose(data.medication_checklist?.clopidogrel_last_dose || '');
      setEditHeightFt(data.height_feet ? String(data.height_feet) : '');
      setEditHeightIn(data.height_inches ? String(data.height_inches) : '');
      setEditWeight(data.weight_kg ? String(data.weight_kg) : '');
    } catch (error) {
      Alert.alert('Error', 'Failed to load patient data');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const computedBSA = () => {
    const ft = parseInt(editHeightFt) || patient?.height_feet || 0;
    const inch = parseInt(editHeightIn) || patient?.height_inches || 0;
    const wt = parseFloat(editWeight) || patient?.weight_kg || 0;
    return calculateBSA(feetInchesToCm(ft, inch), wt);
  };

  const computedGFR = () => {
    if (!patient) return 0;
    const wt = parseFloat(editWeight) || patient.weight_kg || 0;
    const cr = parseFloat(editBloodWork.serum_creatinine || patient.blood_work?.serum_creatinine) || 0;
    return calculateGFR(patient.age, wt, cr, patient.gender === 'Female');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const bsaVal = computedBSA();
      const gfrVal = computedGFR();
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus, notes: editNotes,
          blood_pressure: editBP, heart_rate: editHR, temperature: editTemp, room_sao2: editSao2,
          medical_history: editMedHistory, blood_work: editBloodWork,
          height_feet: parseInt(editHeightFt) || null,
          height_inches: parseInt(editHeightIn) || null,
          weight_kg: parseFloat(editWeight) || null,
          bsa: bsaVal || null, gfr: gfrVal || null,
          medication_checklist: { ...editMedChecklist, clopidogrel_last_dose: editClopLastDose || null },
        }),
      });
      if (!response.ok) throw new Error('Update failed');
      const updated = await response.json();
      setPatient(updated);
      setEditing(false);
      Alert.alert('Success', 'Patient updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update patient');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Patient', 'Are you sure? This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`, { method: 'DELETE' }); router.back(); } catch {} } },
    ]);
  };

  const getStatusColor = (s: string) => s === 'pending' ? '#FFA500' : s === 'cleared' ? '#4CAF50' : '#9E9E9E';

  if (loading) return <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#007AFF" /></View>;
  if (!patient) return null;

  const medHistory = patient.medical_history || {};
  const bloodWork = patient.blood_work || {};
  const medChecklist = patient.medication_checklist || {};
  const displayBSA = patient.bsa || computedBSA();
  const displayGFR = patient.gfr || computedGFR();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity testID="back-button" style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerName}>{patient.name}</Text>
            <Text style={styles.headerMeta}>{patient.age} yrs  {patient.gender}  MRN: {patient.mrn}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(patient.status) }]}>
              <Text style={styles.statusText}>{patient.status.toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity testID="edit-patient-btn" style={styles.headerActionBtn} onPress={() => setEditing(!editing)}>
              <Ionicons name={editing ? 'close' : 'create'} size={22} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity testID="delete-patient-btn" style={styles.headerActionBtn} onPress={handleDelete}>
              <Ionicons name="trash" size={22} color="#FF6B6B" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="call" size={18} color="#007AFF" />  Contact</Text>
          <InfoRow icon="call-outline" label="Phone" value={patient.contact} />
          {patient.email ? <InfoRow icon="mail-outline" label="Email" value={patient.email} /> : null}
        </View>

        {/* Body Measurements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="body" size={18} color="#007AFF" />  Body Measurements</Text>
          {editing ? (
            <View style={styles.rowGap}>
              <View style={{ width: '30%' }}>
                <Text style={styles.editLabel}>Ht (ft)</Text>
                <TextInput style={styles.editInput} value={editHeightFt} onChangeText={setEditHeightFt} keyboardType="numeric" placeholder="5" />
              </View>
              <View style={{ width: '30%' }}>
                <Text style={styles.editLabel}>Ht (in)</Text>
                <TextInput style={styles.editInput} value={editHeightIn} onChangeText={setEditHeightIn} keyboardType="numeric" placeholder="8" />
              </View>
              <View style={{ width: '35%' }}>
                <Text style={styles.editLabel}>Wt (kg)</Text>
                <TextInput style={styles.editInput} value={editWeight} onChangeText={setEditWeight} keyboardType="decimal-pad" placeholder="70" />
              </View>
            </View>
          ) : (
            <View style={styles.rowGap}>
              <MeasureCard label="Height" value={patient.height_feet ? `${patient.height_feet}'${patient.height_inches || 0}"` : '--'} />
              <MeasureCard label="Weight" value={patient.weight_kg ? `${patient.weight_kg} kg` : '--'} />
              <MeasureCard label="BSA" value={displayBSA ? `${displayBSA} m²` : '--'} />
              <MeasureCard label="GFR" value={displayGFR ? `${displayGFR}` : '--'} sub="mL/min" />
            </View>
          )}
        </View>

        {/* Medical History - Two Columns */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="clipboard" size={18} color="#007AFF" />  Medical History</Text>
          {editing ? (
            <View style={styles.checklistGrid}>
              {MEDICAL_CONDITIONS.map((c) => (
                <TouchableOpacity key={c.key} style={styles.checklistItem} onPress={() => setEditMedHistory(p => ({ ...p, [c.key]: !p[c.key] }))}>
                  <View style={[styles.checkbox, editMedHistory[c.key] ? styles.cbRed : styles.cbGrey]}>
                    {editMedHistory[c.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.cbLabel, !editMedHistory[c.key] && styles.cbLabelGrey]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.checklistGrid}>
              {MEDICAL_CONDITIONS.map((c) => (
                <View key={c.key} style={styles.checklistItem}>
                  <View style={[styles.checkbox, medHistory[c.key] ? styles.cbRed : styles.cbGrey]}>
                    {medHistory[c.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.cbLabel, !medHistory[c.key] && styles.cbLabelGrey]}>{c.label}</Text>
                </View>
              ))}
            </View>
          )}
          {patient.previous_surgeries ? <InfoRow icon="medkit-outline" label="Previous Surgeries" value={patient.previous_surgeries} /> : null}
          {patient.allergies ? <InfoRow icon="warning-outline" label="Allergies" value={patient.allergies} /> : null}
        </View>

        {/* Current Medication */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="medkit" size={18} color="#007AFF" />  Current Medication</Text>
          {editing ? (
            MEDICATION_OPTIONS.map((m) => (
              <View key={m.key}>
                <TouchableOpacity style={styles.medRow} onPress={() => {
                  setEditMedChecklist(p => {
                    const newVal = !p[m.key];
                    if (m.key === 'clopidogrel_ticagrelor' && newVal) setShowDatePicker(true);
                    if (m.key === 'clopidogrel_ticagrelor' && !newVal) setEditClopLastDose('');
                    return { ...p, [m.key]: newVal };
                  });
                }}>
                  <View style={[styles.checkbox, editMedChecklist[m.key] ? styles.cbRed : styles.cbGrey]}>
                    {editMedChecklist[m.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.medLabel, !editMedChecklist[m.key] && styles.cbLabelGrey]}>{m.label}</Text>
                </TouchableOpacity>
                {m.key === 'clopidogrel_ticagrelor' && editMedChecklist.clopidogrel_ticagrelor && (
                  <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
                    <Ionicons name="calendar" size={16} color="#007AFF" />
                    <Text style={styles.dateBtnText}>{editClopLastDose ? `Last dose: ${editClopLastDose}` : 'Select last dose date'}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          ) : (
            MEDICATION_OPTIONS.map((m) => (
              <View key={m.key}>
                <View style={styles.medRow}>
                  <View style={[styles.checkbox, medChecklist[m.key] ? styles.cbRed : styles.cbGrey]}>
                    {medChecklist[m.key] && <Ionicons name="checkmark" size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.medLabel, !medChecklist[m.key] && styles.cbLabelGrey]}>{m.label}</Text>
                </View>
                {m.key === 'clopidogrel_ticagrelor' && medChecklist.clopidogrel_ticagrelor && medChecklist.clopidogrel_last_dose && (
                  <View style={styles.lastDoseRow}>
                    <Ionicons name="calendar" size={14} color="#FF6B6B" />
                    <Text style={styles.lastDoseText}>Last dose: {medChecklist.clopidogrel_last_dose}</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="pulse" size={18} color="#007AFF" />  Vital Signs</Text>
          {editing ? (
            <>
              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}><Text style={styles.editLabel}>BP</Text><TextInput style={styles.editInput} value={editBP} onChangeText={setEditBP} placeholder="120/80" /></View>
                <View style={{ flex: 1 }}><Text style={styles.editLabel}>HR</Text><TextInput style={styles.editInput} value={editHR} onChangeText={setEditHR} placeholder="72 bpm" /></View>
              </View>
              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}><Text style={styles.editLabel}>Temp</Text><TextInput style={styles.editInput} value={editTemp} onChangeText={setEditTemp} placeholder="98.6°F" /></View>
                <View style={{ flex: 1 }}><Text style={styles.editLabel}>SaO2</Text><TextInput style={styles.editInput} value={editSao2} onChangeText={setEditSao2} placeholder="98%" /></View>
              </View>
            </>
          ) : (
            <View style={styles.vitalsRow}>
              <VitalCard icon="heart" label="BP" value={patient.blood_pressure || '--'} color="#FF6B6B" />
              <VitalCard icon="pulse" label="HR" value={patient.heart_rate || '--'} color="#4CAF50" />
              <VitalCard icon="thermometer" label="Temp" value={patient.temperature || '--'} color="#FFA500" />
              <VitalCard icon="cloud" label="SaO2" value={patient.room_sao2 || '--'} color="#2196F3" />
            </View>
          )}
        </View>

        {/* Blood Work */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="flask" size={18} color="#007AFF" />  Blood Work</Text>
          {editing ? (
            BLOOD_WORK_FIELDS.map((f) => (
              <View key={f.key}><Text style={styles.editLabel}>{f.label}</Text>
                <TextInput style={styles.editInput} value={editBloodWork[f.key] || ''} onChangeText={(v) => setEditBloodWork(p => ({ ...p, [f.key]: v }))} placeholder={f.unit} keyboardType="decimal-pad" />
              </View>
            ))
          ) : (
            <>
              {BLOOD_WORK_FIELDS.map((f) => (
                <View key={f.key} style={styles.bwRow}>
                  <Text style={styles.bwLabel}>{f.label}</Text>
                  <Text style={[styles.bwValue, !bloodWork[f.key] && styles.bwMissing]}>{bloodWork[f.key] || 'N/R'}</Text>
                  {bloodWork[f.key] ? <Text style={styles.bwUnit}>{f.unit}</Text> : null}
                </View>
              ))}
              {displayGFR > 0 && (
                <View style={styles.gfrRow}>
                  <Ionicons name="calculator" size={16} color="#007AFF" />
                  <Text style={styles.gfrText}>GFR (auto): <Text style={styles.gfrValue}>{displayGFR} mL/min</Text></Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Surgery Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="calendar" size={18} color="#007AFF" />  Surgery Info</Text>
          <InfoRow icon="calendar-outline" label="Surgery Date" value={patient.surgery_date || 'Not scheduled'} />
          <InfoRow icon="cut-outline" label="Procedure" value={patient.procedure_type || 'Not specified'} />
          <InfoRow icon="person-outline" label="Surgeon" value={patient.surgeon_name || 'Not assigned'} />
        </View>

        {/* Notes & Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}><Ionicons name="document-text" size={18} color="#007AFF" />  Notes & Status</Text>
          {editing ? (
            <>
              <Text style={styles.editLabel}>Status</Text>
              <View style={styles.statusRow}>
                {['pending', 'cleared', 'completed'].map((s) => (
                  <TouchableOpacity key={s} style={[styles.statusChip, editStatus === s && { backgroundColor: getStatusColor(s) }]} onPress={() => setEditStatus(s)}>
                    <Text style={[styles.statusChipText, editStatus === s && { color: '#FFF' }]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.editLabel}>Notes</Text>
              <TextInput style={[styles.editInput, { height: 80, textAlignVertical: 'top' }]} value={editNotes} onChangeText={setEditNotes} multiline placeholder="Notes" />
            </>
          ) : (
            <InfoRow icon="document-text-outline" label="Notes" value={patient.notes || 'No notes'} />
          )}
        </View>

        {editing && (
          <TouchableOpacity testID="save-patient-btn" style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
          </TouchableOpacity>
        )}
        <View style={{ height: 40 }} />

        {/* Date Picker Modal */}
        <Modal visible={showDatePicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Last Dose Date</Text>
              <ScrollView style={{ maxHeight: 300 }}>
                {generateDateOptions().map((d) => (
                  <TouchableOpacity key={d} style={[styles.dateOpt, editClopLastDose === d && styles.dateOptActive]} onPress={() => { setEditClopLastDose(d); setShowDatePicker(false); }}>
                    <Text style={[styles.dateOptText, editClopLastDose === d && { color: '#FFF', fontWeight: '600' }]}>
                      {new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.modalClose} onPress={() => setShowDatePicker(false)}>
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color="#888" />
      <View style={styles.infoContent}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>
    </View>
  );
}

function VitalCard({ icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <View style={styles.vitalCard}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.vitalValue}>{value}</Text>
      <Text style={styles.vitalLabel}>{label}</Text>
    </View>
  );
}

function MeasureCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={styles.measureCard}>
      <Text style={styles.measureLabel}>{label}</Text>
      <Text style={styles.measureValue}>{value}</Text>
      {sub ? <Text style={styles.measureSub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  scrollView: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { backgroundColor: '#007AFF', padding: 20, paddingTop: 48, flexDirection: 'row', alignItems: 'flex-start' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerContent: { flex: 1 },
  headerName: { fontSize: 22, fontWeight: 'bold', color: '#FFF', marginBottom: 4 },
  headerMeta: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginBottom: 8 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, color: '#FFF', fontWeight: '700' },
  headerActions: { flexDirection: 'column', gap: 8 },
  headerActionBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },

  section: { backgroundColor: '#FFF', margin: 12, marginBottom: 0, borderRadius: 12, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },

  infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  infoContent: { marginLeft: 12, flex: 1 },
  infoLabel: { fontSize: 12, color: '#999', marginBottom: 2 },
  infoValue: { fontSize: 15, color: '#333' },

  rowGap: { flexDirection: 'row', gap: 8 },
  measureCard: { flex: 1, backgroundColor: '#F8F8F8', borderRadius: 10, padding: 12, alignItems: 'center' },
  measureLabel: { fontSize: 11, color: '#999', fontWeight: '600' },
  measureValue: { fontSize: 17, fontWeight: '700', color: '#333', marginTop: 4 },
  measureSub: { fontSize: 10, color: '#999', marginTop: 2 },

  // Two-column checklist
  checklistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  checklistItem: { flexDirection: 'row', alignItems: 'center', width: '48%', paddingVertical: 7 },
  checkbox: { width: 22, height: 22, borderRadius: 5, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  cbRed: { backgroundColor: '#E53935' },
  cbGrey: { backgroundColor: '#D5D5D5' },
  cbLabel: { fontSize: 14, color: '#333', fontWeight: '500' },
  cbLabelGrey: { color: '#AAA' },

  // Medication
  medRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  medLabel: { fontSize: 15, color: '#333', fontWeight: '500' },
  dateBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F7FF', padding: 10, borderRadius: 8, marginLeft: 30, marginBottom: 6, gap: 6 },
  dateBtnText: { fontSize: 13, color: '#007AFF', fontWeight: '500' },
  lastDoseRow: { flexDirection: 'row', alignItems: 'center', marginLeft: 30, marginBottom: 6, gap: 6 },
  lastDoseText: { fontSize: 13, color: '#FF6B6B', fontWeight: '600' },

  // Vitals
  vitalsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  vitalCard: { alignItems: 'center', backgroundColor: '#F8F8F8', borderRadius: 10, padding: 14, width: '23%' },
  vitalValue: { fontSize: 15, fontWeight: '700', color: '#333', marginTop: 6 },
  vitalLabel: { fontSize: 11, color: '#999', marginTop: 2 },

  // Blood Work
  bwRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  bwLabel: { flex: 1, fontSize: 14, color: '#666' },
  bwValue: { fontSize: 16, fontWeight: '700', color: '#333', marginRight: 4 },
  bwMissing: { color: '#CCC', fontWeight: '400', fontStyle: 'italic' },
  bwUnit: { fontSize: 12, color: '#999' },
  gfrRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F7FF', padding: 10, borderRadius: 8, marginTop: 10, gap: 6 },
  gfrText: { fontSize: 14, color: '#333' },
  gfrValue: { fontWeight: '700', color: '#007AFF' },

  // Edit
  editLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginTop: 10, marginBottom: 4 },
  editInput: { backgroundColor: '#F5F5F5', borderRadius: 8, padding: 12, fontSize: 15, borderWidth: 1, borderColor: '#E0E0E0' },
  statusRow: { flexDirection: 'row', gap: 8 },
  statusChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#E0E0E0' },
  statusChipText: { fontSize: 14, color: '#666' },

  saveBtn: { backgroundColor: '#007AFF', margin: 12, borderRadius: 12, padding: 16, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '60%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 16, textAlign: 'center' },
  dateOpt: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', borderRadius: 8 },
  dateOptActive: { backgroundColor: '#007AFF' },
  dateOptText: { fontSize: 16, color: '#333' },
  modalClose: { marginTop: 12, padding: 14, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 12 },
  modalCloseText: { fontSize: 16, color: '#666', fontWeight: '600' },
});
