// Projects — Figma layout: white search bar, pill filter chips with live counts, project cards.
// Head sees all projects, a team member sees only their own (backend filters by engineerId).
// Data, search and filtering logic unchanged — only the presentation follows the Figma design.
import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { ProjectsAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, EmptyState, Badge, RefreshScroll, colors } from '../components/ui';
import { radius, statusColor } from '../theme';

const FILTERS = ['All', 'Work In Progress', 'Material Pending', 'On Hold', 'Delayed', 'Completed'];
const SHORT = { 'All': 'All', 'Work In Progress': 'In progress', 'Material Pending': 'Material', 'On Hold': 'On hold', 'Delayed': 'Delayed', 'Completed': 'Done' };

export default function ProjectsScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => ProjectsAPI.list(), []);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');

  const all = Array.isArray(data) ? data : [];
  const counts = useMemo(() => {
    const m = { All: all.length };
    FILTERS.slice(1).forEach((f) => { m[f] = all.filter((p) => p.status === f).length; });
    return m;
  }, [all]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((p) => {
      if (filter !== 'All' && p.status !== filter) return false;
      if (!needle) return true;
      return [p.name, p.client, p.location, p.engineerName].filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
  }, [all, q, filter]);

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading projects…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput style={styles.search} value={q} onChangeText={setQ} placeholder="Search project or engineer" placeholderTextColor={colors.muted} />
        {q ? <TouchableOpacity onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={colors.muted} /></TouchableOpacity> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const on = filter === f;
          return (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && { color: colors.white }]}>{SHORT[f]}{counts[f] ? ` ${counts[f]}` : ''}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <RefreshScroll refreshing={refreshing} onRefresh={refresh} contentStyle={{ paddingTop: 6 }}>
        {list.length === 0 ? (
          <EmptyState title="No projects found" subtitle={q || filter !== 'All' ? 'Try a different search or filter.' : 'Projects will appear here once assigned.'} />
        ) : list.map((p) => (
          <Card key={p.id} style={{ marginBottom: 12 }} onPress={() => navigation.navigate('ProjectDetail', { id: p.id, name: p.name })}>
            <View style={styles.rowBetween}>
              <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
              <Badge value={p.status} />
            </View>
            <Text style={styles.sub} numberOfLines={1}>{[p.client, p.location].filter(Boolean).join(' · ') || '—'}</Text>
            <View style={styles.footer}>
              <Text style={styles.eng}>Engineer: <Text style={styles.engName}>{p.engineerName || 'Unassigned'}</Text></Text>
              {p.priority ? <Badge value={p.priority} /> : null}
            </View>
          </Card>
        ))}
      </RefreshScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, margin: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  search: { flex: 1, paddingVertical: 11, fontSize: 15, color: colors.text },
  chipsScroll: { flexGrow: 0, flexShrink: 0, maxHeight: 44, marginBottom: 2 },
  chips: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: { height: 34, paddingHorizontal: 15, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12.5, fontWeight: '700', color: colors.text },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 16, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 5 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  eng: { fontSize: 13, color: colors.muted },
  engName: { color: colors.text, fontWeight: '700' },
});
