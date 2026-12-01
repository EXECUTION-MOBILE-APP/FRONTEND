// Daily Reports — date-grouped list of submitted updates (project + status badge,
// "engineer · N photos · progress", chevron). Head sees the whole team; a member sees their own.
// A floating button opens the submit form (team members only). Data/logic unchanged.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { useAuth } from '../auth/AuthContext';
import { ReportsAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, FAB, colors } from '../components/ui';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '');

export default function DailyReportsScreen({ navigation }) {
  const { isHead } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => ReportsAPI.list(), []);
  const reports = Array.isArray(data) ? data : (data?.reports || []);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading reports…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  const groups = {};
  reports.forEach((r) => { const d = r.reportDate || String(r.createdAt || '').slice(0, 10); (groups[d] = groups[d] || []).push(r); });
  const dates = Object.keys(groups).sort().reverse();

  return (
    <View style={styles.fill}>
      <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
        {reports.length === 0 ? (
          <EmptyState icon="document-text-outline" title="No daily updates yet" subtitle={isHead ? 'Updates submitted by the team will appear here.' : 'Tap the button below to submit the first one.'} />
        ) : dates.map((d) => (
          <View key={d} style={{ marginBottom: 8 }}>
            <Text style={styles.date}>{fmt(d)} · {groups[d].length} received</Text>
            {groups[d].map((r) => {
              const photos = (r.photos || []).length;
              const prog = r.progressPercent != null ? ` · Progress ${Math.round(r.progressPercent)}%` : '';
              return (
                <Card key={r.id || r._id} style={styles.row} onPress={() => navigation.navigate('ReportDetail', { id: r.id || r._id, title: r.projectName })}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.proj} numberOfLines={1}>{r.projectName}</Text>
                      {r.projectStatus ? <Badge value={r.projectStatus} /> : null}
                    </View>
                    <Text style={styles.sub} numberOfLines={1}>{r.engineerName}{photos ? ` · ${photos} photo${photos === 1 ? '' : 's'}` : ''}{prog}</Text>
                    {r.materialRequired ? <Text style={styles.matLine}><Ionicons name="cube-outline" size={11} color={colors.amber} /> Material: {r.materialStatus || 'Required'}</Text> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </Card>
              );
            })}
          </View>
        ))}
      </RefreshScroll>
      {!isHead ? <FAB icon="add" label="Daily Update" onPress={() => navigation.navigate('SubmitUpdate')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  date: { fontSize: 13, fontWeight: '800', color: colors.navy, marginBottom: 9, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingVertical: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  proj: { fontSize: 14.5, fontWeight: '800', color: colors.text, flex: 1 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  matLine: { fontSize: 11.5, color: colors.amber, fontWeight: '700', marginTop: 5 },
});
