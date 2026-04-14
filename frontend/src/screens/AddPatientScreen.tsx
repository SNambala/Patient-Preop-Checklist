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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
}

export default function AddPatientScreen() {
  const [loading, setLoading] = useState(false);
  
  // Basic Info
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [mrn, setMrn] = useState('');
  
  // Medical History
  const [previousSurgeries, setPreviousSurgeries] = useState('');
  const [chronicConditions, setChronicConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  
  // Medications
  const [currentMedication, setCurrentMedication] = useState('');
  const [medications, setMedications] = useState<Medication[]>([]);
  
  // Pre-op Tests
  const [bloodPressure, setBloodPressure] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [temperature, setTemperature] = useState('');
  const [bloodWorkNotes, setBloodWorkNotes] = useState('');
  
  // Surgery Info
  const [surgeryDate, setSurgeryDate] = useState('');
  const [procedureType, setProcedureType] = useState('');
  const [surgeonName, setSurgeonName] = useState('');
  const [notes, setNotes] = useState('');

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
          previous_surgeries: previousSurgeries,
          chronic_conditions: chronicConditions,
          allergies,
          medications,
          blood_pressure: bloodPressure,
          heart_rate: heartRate,
          temperature,
          blood_work_notes: bloodWorkNotes,
          surgery_date: surgeryDate,
          procedure_type: procedureType,
          surgeon_name: surgeonName,
          notes,
          status: 'pending',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create patient');
      }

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
    setName('');
    setAge('');
    setGender('Male');
    setContact('');
    setEmail('');
    setMrn('');
    setPreviousSurgeries('');
    setChronicConditions('');
    setAllergies('');
    setMedications([]);
    setBloodPressure('');
    setHeartRate('');
    setTemperature('');
    setBloodWorkNotes('');
    setSurgeryDate('');
    setProcedureType('');
    setSurgeonName('');
    setNotes('');
  };

  const addMedication = () => {
    if (currentMedication.trim()) {
      const parts = currentMedication.split(',').map(s => s.trim());
      if (parts.length >= 2) {
        setMedications([...medications, {
          name: parts[0],
          dosage: parts[1],
          frequency: parts[2] || 'As needed'
        }]);
        setCurrentMedication('');
      } else {
        Alert.alert('Format', 'Use format: Medicine, Dosage, Frequency');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Basic Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="person" size={20} color="#007AFF" /> Basic Information
          </Text>
          
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Full name"
          />

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Age *</Text>
              <TextInput
                style={styles.input}
                value={age}
                onChangeText={setAge}
                placeholder="Age"
                keyboardType="numeric"
              />
            </View>
            
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Gender *</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={gender}
                  onValueChange={setGender}
                  style={styles.picker}
                >
                  <Picker.Item label="Male" value="Male" />
                  <Picker.Item label="Female" value="Female" />
                  <Picker.Item label="Other" value="Other" />
                </Picker>
              </View>
            </View>
          </View>

          <Text style={styles.label}>Contact *</Text>
          <TextInput
            style={styles.input}
            value={contact}
            onChangeText={setContact}
            placeholder="Phone number"
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Medical Record Number (MRN) *</Text>
          <TextInput
            style={styles.input}
            value={mrn}
            onChangeText={setMrn}
            placeholder="MRN"
          />
        </View>

        {/* Medical History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="document-text" size={20} color="#007AFF" /> Medical History
          </Text>
          
          <Text style={styles.label}>Previous Surgeries</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={previousSurgeries}
            onChangeText={setPreviousSurgeries}
            placeholder="List previous surgeries"
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Chronic Conditions</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={chronicConditions}
            onChangeText={setChronicConditions}
            placeholder="Diabetes, Hypertension, etc."
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Allergies</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={allergies}
            onChangeText={setAllergies}
            placeholder="Drug allergies, food allergies, etc."
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Vital Signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="pulse" size={20} color="#007AFF" /> Vital Signs
          </Text>
          
          <Text style={styles.label}>Blood Pressure</Text>
          <TextInput
            style={styles.input}
            value={bloodPressure}
            onChangeText={setBloodPressure}
            placeholder="120/80 mmHg"
          />

          <Text style={styles.label}>Heart Rate</Text>
          <TextInput
            style={styles.input}
            value={heartRate}
            onChangeText={setHeartRate}
            placeholder="72 bpm"
          />

          <Text style={styles.label}>Temperature</Text>
          <TextInput
            style={styles.input}
            value={temperature}
            onChangeText={setTemperature}
            placeholder="98.6°F"
          />

          <Text style={styles.label}>Blood Work Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={bloodWorkNotes}
            onChangeText={setBloodWorkNotes}
            placeholder="Lab results and notes"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Surgery Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="medical" size={20} color="#007AFF" /> Surgery Information
          </Text>
          
          <Text style={styles.label}>Surgery Date</Text>
          <TextInput
            style={styles.input}
            value={surgeryDate}
            onChangeText={setSurgeryDate}
            placeholder="YYYY-MM-DD"
          />

          <Text style={styles.label}>Procedure Type</Text>
          <TextInput
            style={styles.input}
            value={procedureType}
            onChangeText={setProcedureType}
            placeholder="Type of surgery"
          />

          <Text style={styles.label}>Surgeon Name</Text>
          <TextInput
            style={styles.input}
            value={surgeonName}
            onChangeText={setSurgeonName}
            placeholder="Dr. Name"
          />

          <Text style={styles.label}>Additional Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Any additional information"
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Adding Patient...' : 'Add Patient'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  section: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  pickerContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  picker: {
    height: 48,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginVertical: 24,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
