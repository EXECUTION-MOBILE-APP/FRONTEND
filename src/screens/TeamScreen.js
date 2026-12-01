// Team & Logins — the Execution Head sees the team members (read-only on mobile).
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { useAuth } from '../auth/AuthContext';
import { UsersAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, FAB, colors } from '../components/ui';

export default function TeamScreen({ navigation }) {
  const { isHead } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => UsersAPI.list(), []);
  const list = (Array.isArray(data) ? data : (data?.users || [])).filter(Boolean);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading team…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
    <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
      {list.length === 0 ? (
        <EmptyState icon="people-outline" title="No team members" />
      ) : list.map((u) => {
        const initials = String(u.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
        return (
          <Card key={u.id || u._id} style={styles.item}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{u.name}</Text>
              <Text style={styles.sub}>{u.designation || (u.role === 'head' ? 'Execution Head' : 'Execution Team')}{u.employeeId ? ` · ${u.employeeId}` : ''}</Text>
              {u.phone ? <Text style={styles.sub}><Ionicons name="call-outline" size={11} color={colors.muted} /> {u.phone}</Text> : null}
            </View>
            {u.active === false ? <Badge value="Inactive" /> : <Badge value={u.role === 'head' ? 'Head' : 'Member'} />}
          </Card>
        );
      })}
    </RefreshScroll>
    {isHead ? <FAB icon="person-add" label="Add member" onPress={() => navigation.navigate('NewTeamMember')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
});
