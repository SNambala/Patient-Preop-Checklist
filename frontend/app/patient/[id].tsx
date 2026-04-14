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

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  contact: string;
  email?: string;
  mrn: string;
  previous_surgeries: string;
  chronic_conditions: string;
  allergies: string;
  medications: { name: string; dosage: string; frequency: string }[];
  blood_pressure: string;
  heart_rate: string;
  temperature: string;
  blood_work_notes: string;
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
  const [editBloodWork, setEditBloodWork] = useState('');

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
      setEditBloodWork(data.blood_work_notes);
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
          blood_work_notes: editBloodWork,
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!patient) return null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity testID="back-button" style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerName}>{patient.name}</Text>
            <Text style={styles.headerMeta}>
              {patient.age} yrs • {patient.gender} • MRN: {patient.mrn}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(patient.status) }]}>
              <Text style={styles.statusText}>{patient.status.toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              testID="edit-patient-btn"
              style={styles.headerActionBtn}
              onPress={() => setEditing(!editing)}
            >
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

        {/* Medical History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="document-text" size={18} color="#007AFF" />  Medical History
          </Text>
          <InfoRow icon="medkit-outline" label="Previous Surgeries" value={patient.previous_surgeries || 'None recorded'} />
          <InfoRow icon="heart-outline" label="Chronic Conditions" value={patient.chronic_conditions || 'None recorded'} />
          <InfoRow icon="warning-outline" label="Allergies" value={patient.allergies || 'None recorded'} />
        </View>

        {/* Medications */}
        {patient.medications && patient.medications.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="medical" size={18} color="#007AFF" />  Current Medications
            </Text>
            {patient.medications.map((med, index) => (
              <View key={index} style={styles.medRow}>
                <Text style={styles.medName}>{med.name}</Text>
                <Text style={styles.medDetail}>{med.dosage} • {med.frequency}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="pulse" size={18} color="#007AFF" />  Vital Signs & Tests
          </Text>
          {editing ? (
            <>
              <Text style={styles.editLabel}>Blood Pressure</Text>
              <TextInput style={styles.editInput} value={editBP} onChangeText={setEditBP} placeholder="120/80 mmHg" />
              <Text style={styles.editLabel}>Heart Rate</Text>
              <TextInput style={styles.editInput} value={editHR} onChangeText={setEditHR} placeholder="72 bpm" />
              <Text style={styles.editLabel}>Temperature</Text>
              <TextInput style={styles.editInput} value={editTemp} onChangeText={setEditTemp} placeholder="98.6°F" />
              <Text style={styles.editLabel}>Blood Work Notes</Text>
              <TextInput style={[styles.editInput, styles.textArea]} value={editBloodWork} onChangeText={setEditBloodWork} placeholder="Lab results" multiline />
            </>
          ) : (
            <>
              <View style={styles.vitalsRow}>
                <VitalCard icon="heart" label="BP" value={patient.blood_pressure || '--'} color="#FF6B6B" />
                <VitalCard icon="pulse" label="HR" value={patient.heart_rate || '--'} color="#4CAF50" />
                <VitalCard icon="thermometer" label="Temp" value={patient.temperature || '--'} color="#FFA500" />
              </View>
              {patient.blood_work_notes ? <InfoRow icon="flask-outline" label="Blood Work" value={patient.blood_work_notes} /> : null}
              {patient.imaging_notes ? <InfoRow icon="images-outline" label="Imaging" value={patient.imaging_notes} /> : null}
            </>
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
            <Ionicons name="clipboard" size={18} color="#007AFF" />  Notes & Status
          </Text>
          {editing ? (
            <>
              <Text style={styles.editLabel}>Status</Text>
              <View style={styles.statusPickerRow}>
                {['pending', 'cleared', 'completed'].map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.statusOption,
                      editStatus === s && { backgroundColor: getStatusColor(s) },
                    ]}
                    onPress={() => setEditStatus(s)}
                  >
                    <Text style={[styles.statusOptionText, editStatus === s && { color: '#FFF' }]}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.editLabel}>Notes</Text>
              <TextInput
                style={[styles.editInput, styles.textArea]}
                value={editNotes}
                onChangeText={setEditNotes}
                placeholder="Additional notes"
                multiline
              />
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
          <TouchableOpacity
            testID="save-patient-btn"
            style={[styles.saveButton, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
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

  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingTop: 48,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerContent: { flex: 1 },
  headerName: { fontSize: 22, fontWeight: 'bold', color: '#FFF', marginBottom: 4 },
  headerMeta: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginBottom: 8 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, color: '#FFF', fontWeight: '700' },
  headerActions: { flexDirection: 'column', gap: 8 },
  headerActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  section: {
    backgroundColor: '#FFF',
    margin: 12,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  infoContent: { marginLeft: 12, flex: 1 },
  infoLabel: { fontSize: 12, color: '#999', marginBottom: 2 },
  infoValue: { fontSize: 15, color: '#333' },

  medRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  medName: { fontSize: 15, fontWeight: '600', color: '#333' },
  medDetail: { fontSize: 13, color: '#666', marginTop: 2 },

  vitalsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  vitalCard: {
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 16,
    width: '30%',
  },
  vitalValue: { fontSize: 16, fontWeight: '700', color: '#333', marginTop: 8 },
  vitalLabel: { fontSize: 12, color: '#999', marginTop: 4 },

  editLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginTop: 12, marginBottom: 6 },
  editInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  textArea: { height: 80, textAlignVertical: 'top' },

  statusPickerRow: { flexDirection: 'row', gap: 8 },
  statusOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFF',
  },
  statusOptionText: { fontSize: 14, color: '#666' },

  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  docInfo: { marginLeft: 12, flex: 1 },
  docName: { fontSize: 15, color: '#333' },
  docType: { fontSize: 12, color: '#999' },

  saveButton: {
    backgroundColor: '#007AFF',
    margin: 12,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
