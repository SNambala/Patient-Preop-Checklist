import * as React from 'react';
import { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { NotifProvider, useNotif } from '../src/context/NotifContext';
import { Ionicons } from '@expo/vector-icons';
import { SpeedInsights } from '@vercel/speed-insights/react';

function ToastBanner() {
  const { latestToast, dismissToast } = useNotif();
  const opacity = React.useRef(new Animated.Value(0)).current;
  const router = useRouter();

  useEffect(() => {
    if (latestToast) {
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.delay(4000),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [latestToast]);

  if (!latestToast) return null;

  const iconMap: Record<string, { name: any; color: string }> = {
    new_patient: { name: 'person-add', color: '#007AFF' },
    status_change: { name: 'swap-horizontal', color: '#FFA500' },
    surgery_scheduled: { name: 'calendar', color: '#4CAF50' },
  };
  const icon = iconMap[latestToast.type] || { name: 'notifications', color: '#007AFF' };

  return (
    <Animated.View style={[ts.toast, { opacity }]}>
      <TouchableOpacity
        style={ts.toastInner}
        onPress={() => {
          dismissToast();
          if (latestToast.patient_id) router.push(`/patient/${latestToast.patient_id}`);
        }}
        activeOpacity={0.9}
      >
        <View style={[ts.iconWrap, { backgroundColor: icon.color + '20' }]}>
          <Ionicons name={icon.name} size={20} color={icon.color} />
        </View>
        <View style={ts.textWrap}>
          <Text style={ts.title}>{latestToast.title}</Text>
          <Text style={ts.msg} numberOfLines={1}>{latestToast.message}</Text>
        </View>
        <TouchableOpacity onPress={dismissToast} style={ts.closeBtn}>
          <Ionicons name="close" size={18} color="#999" />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) router.replace('/(auth)/login');
    else if (user && inAuthGroup) router.replace('/(tabs)');
  }, [user, loading, segments]);

  return (
    <View style={{ flex: 1 }}>
      <Slot />
      {user && <ToastBanner />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotifProvider>
        <RootLayoutNav />
        {Platform.OS === 'web' && <SpeedInsights />}
      </NotifProvider>
    </AuthProvider>
  );
}

const ts = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  toastInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textWrap: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 2 },
  msg: { fontSize: 13, color: '#666' },
  closeBtn: { padding: 4, marginLeft: 8 },
});
