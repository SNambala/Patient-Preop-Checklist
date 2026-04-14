import { Tabs, useRouter } from 'expo-router';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNotif } from '../../src/context/NotifContext';

function NotifBadge() {
  const { unreadCount } = useNotif();
  if (unreadCount === 0) return null;
  return (
    <View style={bs.badge}>
      <Text style={bs.badgeT}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
    </View>
  );
}

function PatientHeaderBell() {
  const { unreadCount } = useNotif();
  const router = useRouter();
  return (
    <TouchableOpacity
      testID="header-bell-btn"
      style={bs.bellBtn}
      onPress={() => router.push('/(tabs)/notifications')}
    >
      <Ionicons
        name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
        size={24}
        color={unreadCount > 0 ? '#FF3B30' : '#666'}
      />
      {unreadCount > 0 && (
        <View style={bs.bellBadge}>
          <Text style={bs.bellBadgeT}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Patients',
          headerRight: () => (
            <PatientHeaderBell />
          ),
          headerRightContainerStyle: { paddingRight: 8 },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add Patient',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="notifications" size={size} color={color} />
              <NotifBadge />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const bs = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: '#FF3B30',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeT: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  bellBtn: {
    marginRight: 16,
    padding: 4,
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeT: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '700',
  },
});
