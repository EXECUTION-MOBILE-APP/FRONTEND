// Design Requests — Figma layout: filter chips (Open / In review / Shared) + status cards
// ("Raised by … · date", View details). Raised to the Design team via the existing API.
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { DesignRequestsAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, FAB, colors } from '../components/ui';
import { radius } from '../theme';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '');
const FILTERS = ['All', 'Open', 'In review', 'Shared'];
const bucket = (s = '') => {
  const v = String(s).toLowerCase();
  if (/review/.test(v)) return 'In review';
  if (/shared|approved|delivered|complete/.test(v)) return 'Shared';
  return 'Open';
};

export default function DesignRequestsScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => DesignRequestsAPI.list(), []);
  const [filter, setFilter] = useState('All');
  const all = Array.isArray(data) ? data : (data?.requests || data?.designRequests || []);

  const counts = useMemo(() => {
    const m = { All: all.length, Open: 0, 'In review': 0, Shared: 0 };
    all.forEach((d) => { m[bucket(d.status)] += 1; });
    return m;
  }, [all]);
  const list = filter === 'All' ? all : all.filter((d) => bucket(d.status) === filter);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading design requests…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const on = filter === f;
          return (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && { color: colors.white }]}>{f}{counts[f] ? ` ${counts[f]}` : ''}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <RefreshScroll refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingTop: 6 }}>
        {list.length === 0 ? (
          <EmptyState icon="color-palette-outline" title="No design requests" subtitle="Design requests for your projects appear here." />
        ) : list.map((d) => {
          const shared = bucket(d.status) === 'Shared';
          return (
            <Card key={d.id || d._id || d.ref} style={{ marginBottom: 11 }}>
              <View style={styles.rowBetween}>
                <Badge value={d.status || 'Requested'} />
                {d.priority ? <Text style={styles.pri}>{d.priority}</Text> : null}
              </View>
              <Text style={styles.title} numberOfLines={2}>{d.requirement || d.title || d.projectName || 'Design request'}</Text>
              <Text style={styles.sub}>{[d.projectName, d.requestedByUser ? `Raised by ${d.requestedByUser}` : (d.requestedBy || ''), fmt(d.createdAt)].filter(Boolean).join(' · ')}</Text>
              <View style={styles.linkRow}>
                <Ionicons name={shared ? 'document-text-outline' : 'eye-outline'} size={14} color={colors.accent} />
                <Text style={styles.link}>{shared ? 'Drawing shared' : 'View details'}</Text>
                {(d.attachments || []).length ? <Text style={styles.att}>· {(d.attachments || []).length} file(s)</Text> : null}
              </View>
            </Card>
          );
        })}
      </RefreshScroll>
      <FAB icon="add" label="New design request" onPress={() => navigation.navigate('NewDesignRequest')} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  chipsScroll: { flexGrow: 0, flexShrink: 0, maxHeight: 48, marginTop: 10 },
  chips: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: { height: 34, paddingHorizontal: 15, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12.5, fontWeight: '700', color: colors.text },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pri: { fontSize: 11.5, fontWeight: '700', color: colors.muted },
  title: { fontSize: 14.5, fontWeight: '800', color: colors.text, marginTop: 8 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 5 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 9 },
  link: { fontSize: 12.5, fontWeight: '700', color: colors.accent },
  att: { fontSize: 12, color: colors.muted },
});
