// Material requests — Figma layout: Open / Ordered / Delivered filter chips + request cards
// (item + status badge, "[qty] [unit] · project", "Requested by … · Needed by …"). Read-only
// list of requests raised to Procurement — approval happens in the Procurement portal, so no
// approve/reject here (that is not an Execution-app action).
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { MaterialsAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, colors } from '../components/ui';
import { radius } from '../theme';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '—');
const FILTERS = ['Open', 'Ordered', 'Delivered'];
const bucket = (s = '') => {
  const v = String(s).toLowerCase();
  if (/delivered|received/.test(v)) return 'Delivered';
  if (/ordered|po/.test(v)) return 'Ordered';
  return 'Open'; // pending approval / approved / requested / rejected
};

export default function MaterialRequestsScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => MaterialsAPI.list(), []);
  const [filter, setFilter] = useState('Open');
  const all = Array.isArray(data) ? data : (data?.requests || []);

  const counts = useMemo(() => {
    const m = { Open: 0, Ordered: 0, Delivered: 0 };
    all.forEach((x) => { m[bucket(x.status)] += 1; });
    return m;
  }, [all]);
  const list = all.filter((x) => bucket(x.status) === filter);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading materials…" /></View>;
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
          <EmptyState icon="cube-outline" title={`No ${filter.toLowerCase()} requests`} subtitle="Material requests raised to Procurement appear here." />
        ) : list.map((m) => (
          <Card key={m.id || m._id} style={{ marginBottom: 11 }}
            onPress={m.projectId ? () => navigation.navigate('ProjectDetail', { id: m.projectId, name: m.projectName }) : undefined}>
            <View style={styles.rowBetween}>
              <Text style={styles.item} numberOfLines={2}>{m.material}</Text>
              <Badge value={m.status} />
            </View>
            <Text style={styles.sub}>{[m.qty ? `${m.qty} ${m.unit || ''}`.trim() : '', m.projectName].filter(Boolean).join(' · ')}</Text>
            <Text style={styles.sub}>Requested by {m.createdBy?.name || m.requestedBy || '—'}{m.neededBy ? ` · Needed by ${fmt(m.neededBy)}` : ''}</Text>
            {(m.boq || []).length ? <Text style={styles.sub}><Ionicons name="document-attach-outline" size={12} color={colors.muted} /> {(m.boq || []).length} BOQ file(s)</Text> : null}
          </Card>
        ))}
      </RefreshScroll>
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
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  item: { fontSize: 14.5, fontWeight: '800', color: colors.text, flex: 1 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 5 },
});
