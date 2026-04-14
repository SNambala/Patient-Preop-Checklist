import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNotif } from '../../src/context/NotifContext';
import { useRouter } from 'expo-router';

const ICON_MAP: Record<string, { name: any; color: string }> = {
  new_patient: { name: 'person-add', color: '#007AFF' },
  status_change: { name: 'swap-horizontal', color: '#FFA500' },
  surgery_scheduled: { name: 'calendar', color: '#4CAF50' },
};

export default function NotificationsScreen() {
  const { notifications, unreadCount, markRead, markAllRead, refresh } = useNotif();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => { setRefreshing(true); await refresh(); setRefreshing(false); };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  const renderNotif = ({ item }: { item: any }) => {
    const icon = ICON_MAP[item.type] || { name: 'notifications', color: '#666' };
    return (
      <TouchableOpacity
        testID={`notif-${item.id}`}
        style={[s.card, !item.read && s.cardUnread]}
        onPress={() => { markRead(item.id); if (item.patient_id) router.push(`/patient/${item.patient_id}`); }}
        activeOpacity={0.7}
      >
        <View style={[s.iconWrap, { backgroundColor: icon.color + '20' }]}>
          <Ionicons name={icon.name} size={22} color={icon.color} />
        </View>
        <View style={s.body}>
          <View style={s.titleRow}>
            <Text style={s.title}>{item.title}</Text>
            {!item.read && <View style={s.dot} />}
          </View>
          <Text style={s.msg}>{item.message}</Text>
          <Text style={s.time}>{formatTime(item.created_at)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={s.container}>
      {unreadCount > 0 && (
        <TouchableOpacity testID="mark-all-read-btn" style={s.markAllBtn} onPress={markAllRead}>
          <Ionicons name="checkmark-done" size={18} color="#007AFF" />
          <Text style={s.markAllT}>Mark all as read ({unreadCount})</Text>
        </TouchableOpacity>
      )}
      <FlatList
        data={notifications}
        renderItem={renderNotif}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="notifications-off-outline" size={64} color="#CCC" />
            <Text style={s.emptyT}>No notifications yet</Text>
            <Text style={s.emptyS}>Alerts will appear when patients are added, statuses change, or surgeries are scheduled</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  list: { padding: 12 },
  markAllBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, gap: 6, backgroundColor: '#F0F7FF', margin: 12, marginBottom: 0, borderRadius: 10 },
  markAllT: { fontSize: 14, color: '#007AFF', fontWeight: '600' },
  card: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 8, alignItems: 'flex-start' },
  cardUnread: { backgroundColor: '#F8FAFF', borderLeftWidth: 3, borderLeftColor: '#007AFF' },
  iconWrap: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '700', color: '#333', flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#007AFF' },
  msg: { fontSize: 14, color: '#555', marginBottom: 4 },
  time: { fontSize: 12, color: '#999' },
  empty: { alignItems: 'center', paddingVertical: 80 },
  emptyT: { fontSize: 18, color: '#999', marginTop: 16, fontWeight: '600' },
  emptyS: { fontSize: 13, color: '#BBB', marginTop: 8, textAlign: 'center', paddingHorizontal: 40 },
});
