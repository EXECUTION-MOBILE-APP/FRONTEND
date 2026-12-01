// Work Schedule — schedules shared with team members (head sees all, member sees their own).
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { useAuth } from '../auth/AuthContext';
import { WorkScheduleAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, RefreshScroll, FAB, colors } from '../components/ui';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '');

export default function WorkScheduleScreen({ navigation }) {
  const { isHead } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => WorkScheduleAPI.list(), []);
  const list = Array.isArray(data) ? data : (data?.schedules || []);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading schedules…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
    <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
      {list.length === 0 ? (
        <EmptyState icon="calendar-outline" title="No work schedules" subtitle="Schedules shared by the Execution Head appear here." />
      ) : list.map((s) => (
        <Card key={s.id || s._id} style={{ marginBottom: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.proj} numberOfLines={1}>{s.projectName}</Text>
            <Text style={styles.sub}>{fmt(s.createdAt)}</Text>
          </View>
          <Text style={styles.sub}><Ionicons name="person-outline" size={12} color={colors.muted} /> {s.assigneeName}{s.createdBy?.name ? ` · by ${s.createdBy.name}` : ''}</Text>
          {s.workDetails ? <Text style={styles.body}>{s.workDetails}</Text> : null}
          {(s.startDate || s.expectedCompletionDate) ? (
            <Text style={styles.sub}>{s.startDate ? `Start ${fmt(s.startDate)}` : ''}{s.expectedCompletionDate ? ` · Due ${fmt(s.expectedCompletionDate)}` : ''}</Text>
          ) : null}
          {s.instructions ? <Text style={styles.instr}>📌 {s.instructions}</Text> : null}
        </Card>
      ))}
    </RefreshScroll>
    {isHead ? <FAB icon="add" label="Share schedule" onPress={() => navigation.navigate('NewWorkSchedule')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  proj: { fontSize: 15, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  body: { fontSize: 13.5, color: colors.text, marginTop: 7, lineHeight: 19 },
  instr: { fontSize: 13, color: colors.accentDark, marginTop: 7 },
});
