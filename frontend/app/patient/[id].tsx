import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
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

const BLOOD_WORK_FIELDS = [
  { key: 'blood_urea', label: 'Blood Urea', unit: 'mg/dL' },
  { key: 'serum_creatinine', label: 'Serum Creatinine', unit: 'mg/dL' },
  { key: 'hb', label: 'Hb (Hemoglobin)', unit: 'g/dL' },
  { key: 'hba1c', label: 'HbA1C', unit: '%' },
  { key: 'homocysteine', label: 'Homocysteine', unit: 'µmol/L' },
  { key: 'ldl', label: 'LDL', unit: 'mg/dL' },
];

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  contact: string;
  email?: string;
  mrn: string;
  medical_history: Record<string, boolean>;
  previous_surgeries: string;
  allergies: string;
  medications: { name: string; dosage: string; frequency: string }[];
  blood_pressure: string;
  heart_rate: string;
  temperature: string;
  blood_work: Record<string, string>;
  imaging_notes: string;
  surgery_date?: string;
  procedure_type: string;
  surgeon_name: string;
  status: string;
  notes: string;
  documents: any[];
  created_at: string;
  updated_at: string;
}

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit state
  const [editStatus, setEditStatus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editBP, setEditBP] = useState('');
  const [editHR, setEditHR] = useState('');
  const [editTemp, setEditTemp] = useState('');
  const [editMedHistory, setEditMedHistory] = useState<Record<string, boolean>>({});
  const [editBloodWork, setEditBloodWork] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchPatient();
  }, [id]);

  const fetchPatient = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`);
      if (!response.ok) throw new Error('Patient not found');
      const data = await response.json();
      setPatient(data);
      setEditStatus(data.status);
      setEditNotes(data.notes);
      setEditBP(data.blood_pressure);
      setEditHR(data.heart_rate);
      setEditTemp(data.temperature);
      setEditMedHistory(data.medical_history || {});
      setEditBloodWork(data.blood_work || {});
    } catch (error) {
      Alert.alert('Error', 'Failed to load patient data');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          notes: editNotes,
          blood_pressure: editBP,
          heart_rate: editHR,
          temperature: editTemp,
          medical_history: editMedHistory,
          blood_work: editBloodWork,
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
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`, { method: 'DELETE' });
            Alert.alert('Deleted', 'Patient record deleted');
            router.back();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete patient');
          }
        },
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FFA500';
      case 'cleared': return '#4CAF50';
      case 'completed': return '#9E9E9E';
      default: return '#666';
    }
  };

  const toggleEditCondition = (key: string) => {
    setEditMedHistory((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateEditBloodWork = (key: string, value: string) => {
    setEditBloodWork((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!patient) return null;

  const medHistory = patient.medical_history || {};
  const bloodWork = patient.blood_work || {};
  const activeConditions = MEDICAL_CONDITIONS.filter((c) => medHistory[c.key]);
  const inactiveConditions = MEDICAL_CONDITIONS.filter((c) => !medHistory[c.key]);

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

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="call" size={18} color="#007AFF" />  Contact Information
          </Text>
          <InfoRow icon="call-outline" label="Phone" value={patient.contact} />
          {patient.email ? <InfoRow icon="mail-outline" label="Email" value={patient.email} /> : null}
        </View>

        {/* Medical History Checklist */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="clipboard" size={18} color="#007AFF" />  Medical History
          </Text>
          {editing ? (
            <>
              <Text style={styles.editHint}>Tap to toggle conditions:</Text>
              {MEDICAL_CONDITIONS.map((condition) => (
                <TouchableOpacity
                  key={condition.key}
                  testID={`edit-checklist-${condition.key}`}
                  style={styles.checklistRow}
                  onPress={() => toggleEditCondition(condition.key)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, editMedHistory[condition.key] && styles.checkboxChecked]}>
                    {editMedHistory[condition.key] && <Ionicons name="checkmark" size={16} color="#FFF" />}
                  </View>
                  <Text style={styles.checklistLabel}>{condition.label}</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <>
              {activeConditions.length > 0 ? (
                activeConditions.map((c) => (
                  <View key={c.key} style={styles.conditionRow}>
                    <Ionicons name="checkmark-circle" size={20} color="#FF6B6B" />
                    <Text style={styles.conditionTextActive}>{c.label}</Text>
                  </View>
                ))
              ) : null}
              {inactiveConditions.length > 0 ? (
                inactiveConditions.map((c) => (
                  <View key={c.key} style={styles.conditionRow}>
                    <Ionicons name="close-circle-outline" size={20} color="#4CAF50" />
                    <Text style={styles.conditionTextInactive}>{c.label}</Text>
                  </View>
                ))
              ) : null}
            </>
          )}

          {patient.previous_surgeries ? (
            <View style={styles.subSection}>
              <InfoRow icon="medkit-outline" label="Previous Surgeries" value={patient.previous_surgeries} />
            </View>
          ) : null}
          {patient.allergies ? (
            <InfoRow icon="warning-outline" label="Allergies" value={patient.allergies} />
          ) : null}
        </View>

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="pulse" size={18} color="#007AFF" />  Vital Signs
          </Text>
          {editing ? (
            <>
              <Text style={styles.editLabel}>Blood Pressure</Text>
              <TextInput style={styles.editInput} value={editBP} onChangeText={setEditBP} placeholder="120/80 mmHg" />
              <Text style={styles.editLabel}>Heart Rate</Text>
              <TextInput style={styles.editInput} value={editHR} onChangeText={setEditHR} placeholder="72 bpm" />
              <Text style={styles.editLabel}>Temperature</Text>
              <TextInput style={styles.editInput} value={editTemp} onChangeText={setEditTemp} placeholder="98.6°F" />
            </>
          ) : (
            <View style={styles.vitalsRow}>
              <VitalCard icon="heart" label="BP" value={patient.blood_pressure || '--'} color="#FF6B6B" />
              <VitalCard icon="pulse" label="HR" value={patient.heart_rate || '--'} color="#4CAF50" />
              <VitalCard icon="thermometer" label="Temp" value={patient.temperature || '--'} color="#FFA500" />
            </View>
          )}
        </View>

        {/* Blood Work */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="flask" size={18} color="#007AFF" />  Blood Work
          </Text>
          {editing ? (
            <>
              {BLOOD_WORK_FIELDS.map((field) => (
                <View key={field.key}>
                  <Text style={styles.editLabel}>{field.label}</Text>
                  <TextInput
                    testID={`edit-bloodwork-${field.key}`}
                    style={styles.editInput}
                    value={editBloodWork[field.key] || ''}
                    onChangeText={(val) => updateEditBloodWork(field.key, val)}
                    placeholder={field.unit}
                    keyboardType="decimal-pad"
                  />
                </View>
              ))}
            </>
          ) : (
            <View style={styles.bloodWorkGrid}>
              {BLOOD_WORK_FIELDS.map((field) => {
                const val = bloodWork[field.key];
                return (
                  <View key={field.key} style={styles.bloodWorkItem}>
                    <Text style={styles.bloodWorkLabel}>{field.label}</Text>
                    <Text style={[styles.bloodWorkValue, !val && styles.bloodWorkMissing]}>
                      {val || 'Not recorded'}
                    </Text>
                    {val ? <Text style={styles.bloodWorkUnit}>{field.unit}</Text> : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Surgery Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="calendar" size={18} color="#007AFF" />  Surgery Information
          </Text>
          <InfoRow icon="calendar-outline" label="Surgery Date" value={patient.surgery_date || 'Not scheduled'} />
          <InfoRow icon="cut-outline" label="Procedure" value={patient.procedure_type || 'Not specified'} />
          <InfoRow icon="person-outline" label="Surgeon" value={patient.surgeon_name || 'Not assigned'} />
        </View>

        {/* Notes & Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="document-text" size={18} color="#007AFF" />  Notes & Status
          </Text>
          {editing ? (
            <>
              <Text style={styles.editLabel}>Status</Text>
              <View style={styles.statusPickerRow}>
                {['pending', 'cleared', 'completed'].map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.statusOption, editStatus === s && { backgroundColor: getStatusColor(s) }]}
                    onPress={() => setEditStatus(s)}
                  >
                    <Text style={[styles.statusOptionText, editStatus === s && { color: '#FFF' }]}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.editLabel}>Notes</Text>
              <TextInput style={[styles.editInput, styles.textArea]} value={editNotes} onChangeText={setEditNotes} placeholder="Additional notes" multiline />
            </>
          ) : (
            <InfoRow icon="document-text-outline" label="Notes" value={patient.notes || 'No notes'} />
          )}
        </View>

        {/* Documents */}
        {patient.documents && patient.documents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="folder" size={18} color="#007AFF" />  Documents ({patient.documents.length})
            </Text>
            {patient.documents.map((doc, index) => (
              <View key={index} style={styles.docRow}>
                <Ionicons name="document-outline" size={20} color="#007AFF" />
                <View style={styles.docInfo}>
                  <Text style={styles.docName}>{doc.name}</Text>
                  <Text style={styles.docType}>{doc.type}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Save Button */}
        {editing && (
          <TouchableOpacity testID="save-patient-btn" style={[styles.saveButton, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color="#888" />
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function VitalCard({ icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <View style={styles.vitalCard}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.vitalValue}>{value}</Text>
      <Text style={styles.vitalLabel}>{label}</Text>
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
  subSection: { marginTop: 8 },

  infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  infoContent: { marginLeft: 12, flex: 1 },
  infoLabel: { fontSize: 12, color: '#999', marginBottom: 2 },
  infoValue: { fontSize: 15, color: '#333' },

  // Medical History Checklist
  conditionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 },
  conditionTextActive: { fontSize: 15, color: '#333', fontWeight: '600' },
  conditionTextInactive: { fontSize: 15, color: '#999' },
  checklistRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#CCC', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkboxChecked: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  checklistLabel: { fontSize: 16, color: '#333' },
  editHint: { fontSize: 13, color: '#888', marginBottom: 8 },

  // Blood Work
  bloodWorkGrid: { gap: 2 },
  bloodWorkItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  bloodWorkLabel: { flex: 1, fontSize: 14, color: '#666' },
  bloodWorkValue: { fontSize: 16, fontWeight: '700', color: '#333', marginRight: 4 },
  bloodWorkMissing: { color: '#CCC', fontWeight: '400', fontStyle: 'italic' },
  bloodWorkUnit: { fontSize: 12, color: '#999' },

  // Vitals
  vitalsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  vitalCard: { alignItems: 'center', backgroundColor: '#F8F8F8', borderRadius: 12, padding: 16, width: '30%' },
  vitalValue: { fontSize: 16, fontWeight: '700', color: '#333', marginTop: 8 },
  vitalLabel: { fontSize: 12, color: '#999', marginTop: 4 },

  // Edit mode
  editLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginTop: 12, marginBottom: 6 },
  editInput: { backgroundColor: '#F5F5F5', borderRadius: 8, padding: 12, fontSize: 15, borderWidth: 1, borderColor: '#E0E0E0' },
  textArea: { height: 80, textAlignVertical: 'top' },
  statusPickerRow: { flexDirection: 'row', gap: 8 },
  statusOption: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#E0E0E0', backgroundColor: '#FFF' },
  statusOptionText: { fontSize: 14, color: '#666' },

  // Documents
  docRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  docInfo: { marginLeft: 12, flex: 1 },
  docName: { fontSize: 15, color: '#333' },
  docType: { fontSize: 12, color: '#999' },

  saveButton: { backgroundColor: '#007AFF', margin: 12, borderRadius: 12, padding: 16, alignItems: 'center' },
  saveButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
