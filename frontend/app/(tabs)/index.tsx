import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useNotif } from '../../src/context/NotifContext';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const SYNC_INTERVAL = 10000; // 10 seconds

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  mrn: string;
  status: string;
  surgery_date?: string;
  procedure_type: string;
}

export default function PatientListScreen() {
  const router = useRouter();
  const { unreadCount } = useNotif();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const [updatedIds, setUpdatedIds] = useState<Set<string>>(new Set());
  const intervalRef = useRef<any>(null);

  // Auto-sync: poll every 10 seconds for team data sync
  useFocusEffect(
    useCallback(() => {
      fetchPatients();
      intervalRef.current = setInterval(() => {
        fetchPatientsSilent();
      }, SYNC_INTERVAL);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [])
  );

  // Also refresh when app comes to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchPatientsSilent();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [patients, searchQuery, statusFilter]);

  const fetchPatients = async () => {
    try {
      const [patientsRes, updatedRes] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients`),
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications/updated-patients`),
      ]);
      setPatients(await patientsRes.json());
      setUpdatedIds(new Set(await updatedRes.json()));
      setLastSync(new Date());
    } catch (error) {
      console.error('Error fetching patients:', error);
      Alert.alert('Error', 'Failed to load patients');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchPatientsSilent = async () => {
    try {
      const [patientsRes, updatedRes] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients`),
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications/updated-patients`),
      ]);
      setPatients(await patientsRes.json());
      setUpdatedIds(new Set(await updatedRes.json()));
      setLastSync(new Date());
    } catch (error) {
      // Silent fail for background sync
    }
  };

  const filterPatients = () => {
    let filtered = [...patients];

    if (searchQuery) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.mrn.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }

    setFilteredPatients(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPatients();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#FFA500';
      case 'cleared':
        return '#4CAF50';
      case 'completed':
        return '#9E9E9E';
      default:
        return '#666';
    }
  };

  const renderPatientCard = ({ item }: { item: Patient }) => (
    <TouchableOpacity
      testID={`patient-card-${item.id}`}
      style={styles.card}
      onPress={() => router.push(`/patient/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.patientInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.patientName}>{item.name}</Text>
            {updatedIds.has(item.id) && (
              <View style={styles.updatedBell}>
                <Ionicons name="notifications" size={16} color="#FF3B30" />
              </View>
            )}
          </View>
          <Text style={styles.patientMeta}>
            {item.age} yrs • {item.gender} • MRN: {item.mrn}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      {item.procedure_type ? (
        <Text style={styles.procedure}>
          <Ionicons name="medical" size={14} color="#666" /> {item.procedure_type}
        </Text>
      ) : null}
      {item.surgery_date ? (
        <Text style={styles.date}>
          <Ionicons name="calendar" size={14} color="#666" /> {item.surgery_date}
        </Text>
      ) : null}
      <View style={styles.cardArrow}>
        <Ionicons name="chevron-forward" size={20} color="#CCC" />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or MRN..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          testID="patients-bell-btn"
          style={styles.bellButton}
          onPress={() => router.push('/(tabs)/notifications')}
        >
          <Ionicons
            name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
            size={26}
            color={unreadCount > 0 ? '#FF3B30' : '#999'}
          />
          {unreadCount > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.syncBar}>
        <Ionicons name="sync" size={14} color="#4CAF50" />
        <Text style={styles.syncText}>Live sync  Last: {lastSync.toLocaleTimeString()}</Text>
      </View>

      <View style={styles.filterContainer}>
        {['all', 'pending', 'cleared', 'completed'].map((status) => (
          <TouchableOpacity
            key={status}
            style={[
              styles.filterChip,
              statusFilter === status && styles.filterChipActive,
            ]}
            onPress={() => setStatusFilter(status)}
          >
            <Text
              style={[
                styles.filterChipText,
                statusFilter === status && styles.filterChipTextActive,
              ]}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredPatients}
        renderItem={renderPatientCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color="#CCC" />
            <Text style={styles.emptyText}>No patients found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
    gap: 10,
  },
  bellButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '700',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 14,
    color: '#666',
  },
  filterChipTextActive: {
    color: '#FFF',
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  updatedBell: {
    marginBottom: 4,
  },
  patientMeta: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  procedure: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  date: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
  cardArrow: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -10,
  },
  syncBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 6,
  },
  syncText: {
    fontSize: 11,
    color: '#4CAF50',
    fontWeight: '500',
  },
});
