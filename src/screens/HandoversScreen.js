// Handovers from Sales — list with status. Pending ones are reviewed/accepted on the detail screen.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { HandoversAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, colors } from '../components/ui';
import { statusColor } from '../theme';

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export default function HandoversScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => HandoversAPI.list(), []);
  const list = Array.isArray(data) ? data : (data?.handovers || []);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading handovers…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
        {list.length === 0 ? (
          <EmptyState icon="file-tray-full-outline" title="No handovers" subtitle="Handovers submitted by Sales appear here." />
        ) : list.map((h) => (
          <Card key={h.id || h._id} style={{ marginBottom: 11, borderLeftWidth: 4, borderLeftColor: statusColor(h.status).fg }} onPress={() => navigation.navigate('HandoverDetail', { id: h.id || h._id, ref: h.ref })}>
            <View style={styles.rowBetween}>
              <Text style={styles.ref}>{h.ref || 'Handover'}</Text>
              <Badge value={h.status || 'Submitted'} />
            </View>
            <Text style={styles.proj} numberOfLines={2}>{h.projectName || (h.details && h.details.projectLocation) || '—'}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.sub}><Ionicons name="person-outline" size={12} color={colors.muted} /> {h.clientName || (h.details && h.details.clientName) || '—'}</Text>
              {h.projectValue ? <Text style={styles.val}>{inr(h.projectValue)}</Text> : null}
            </View>
            {h.createdBy?.name ? <Text style={styles.sub}>From Sales: {h.createdBy.name}</Text> : null}
            {['Submitted', 'Under Review'].includes(h.status) ? <Text style={styles.review}>Tap to review →</Text> : null}
          </Card>
        ))}
      </RefreshScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ref: { fontSize: 15, fontWeight: '800', color: colors.navy },
  proj: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  val: { fontSize: 14, fontWeight: '800', color: colors.accentDark },
  review: { fontSize: 12.5, color: colors.accentDark, fontWeight: '700', marginTop: 8 },
});
