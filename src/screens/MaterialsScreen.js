// Material Requirements — list of material requests with status; FAB to raise a new one.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { MaterialsAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, FAB, colors } from '../components/ui';
import { statusColor } from '../theme';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '—');

export default function MaterialsScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => MaterialsAPI.list(), []);
  const list = Array.isArray(data) ? data : (data?.requests || []);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading materials…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
        {list.length === 0 ? (
          <EmptyState icon="cube-outline" title="No material requests" subtitle="Raise a request with the button below." />
        ) : list.map((m) => (
          <Card key={m.id || m._id || m.ref} style={{ marginBottom: 11, borderLeftWidth: 4, borderLeftColor: statusColor(m.status).fg }}>
            <View style={styles.rowBetween}>
              <Text style={styles.mat} numberOfLines={2}>{m.material}</Text>
              <Badge value={m.status} />
            </View>
            <Text style={styles.sub}>{m.ref ? `${m.ref} · ` : ''}{m.projectName}</Text>
            <View style={styles.metaRow}>
              {m.qty ? <Text style={styles.meta}>{m.qty} {m.unit || ''}</Text> : null}
              {m.category ? <View style={styles.catTag}><Text style={styles.catText}>{m.category}</Text></View> : null}
              {m.neededBy ? <Text style={styles.meta}><Ionicons name="calendar-outline" size={11} color={colors.muted} /> {fmt(m.neededBy)}</Text> : null}
              {m.deliveryStage ? <Text style={styles.meta}>· {m.deliveryStage}</Text> : null}
            </View>
            {m.spec ? <Text style={styles.sub}>{m.spec}</Text> : null}
          </Card>
        ))}
      </RefreshScroll>
      <FAB icon="add" label="Request material" onPress={() => navigation.navigate('NewMaterial')} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  mat: { fontSize: 15, fontWeight: '800', color: colors.text, flex: 1 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 8 },
  meta: { fontSize: 12.5, color: colors.muted },
  catTag: { backgroundColor: colors.accentLight, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  catText: { fontSize: 11, color: colors.accentDark, fontWeight: '700' },
});
