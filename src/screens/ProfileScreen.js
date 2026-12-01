// Profile & Settings — shows the logged-in user (live from auth), app info, and logout.
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useAuth } from '../auth/AuthContext';
import { Card, Button, KeyVal, SectionTitle, RefreshScroll, colors } from '../components/ui';

export default function ProfileScreen() {
  const { user, isHead, logout, refreshUser } = useAuth();
  const u = user || {};
  const initials = String(u.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const confirmLogout = () => Alert.alert('Log out', 'Are you sure you want to log out?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: logout },
  ]);

  return (
    <RefreshScroll refreshing={false} onRefresh={refreshUser}>
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
        <Text style={styles.name}>{u.name}</Text>
        <View style={styles.roleTag}>
          <Ionicons name={isHead ? 'shield-checkmark' : 'hammer'} size={13} color={colors.accentDark} />
          <Text style={styles.roleText}>{isHead ? 'Execution Head' : 'Execution Team'}</Text>
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <SectionTitle>Account</SectionTitle>
        <KeyVal label="Username" value={u.username} />
        <KeyVal label="Employee ID" value={u.employeeId} />
        <KeyVal label="Designation" value={u.designation} />
        <KeyVal label="Email" value={u.email} />
        <KeyVal label="Phone" value={u.phone} />
      </Card>

      <Card style={{ marginTop: 14 }}>
        <SectionTitle>About</SectionTitle>
        <KeyVal label="App" value="Tesco Execution Mobile" />
        <KeyVal label="Version" value={Constants.expoConfig?.version || '1.0.0'} />
        <Text style={styles.note}>Connected to the live Execution Portal. Changes here sync with the web portal.</Text>
      </Card>

      <Button title="Log out" icon="log-out-outline" variant="danger" onPress={confirmLogout} style={{ marginTop: 18 }} />
    </RefreshScroll>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { color: colors.white, fontSize: 26, fontWeight: '800' },
  name: { fontSize: 19, fontWeight: '800', color: colors.text },
  roleTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.accentLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, marginTop: 8 },
  roleText: { color: colors.accentDark, fontWeight: '700', fontSize: 13 },
  note: { color: colors.muted, fontSize: 12.5, marginTop: 10, lineHeight: 18 },
});
