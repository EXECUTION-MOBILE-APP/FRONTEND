// Dashboard — Figma layout (navy greeting header, "today's updates" hero card, pastel
// attention tiles, projects summary row, pending list). Role-aware and data-identical to before:
// Head sees team-wide figures + pending updates; a team member sees their own sites. All figures
// come from the existing /dashboard API — only the presentation follows the Figma design.
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../hooks';
import { DashboardAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, Badge, colors } from '../components/ui';
import { radius } from '../theme';

function Tile({ value, label, fg, bg, onPress }) {
  return (
    <TouchableOpacity activeOpacity={onPress ? 0.75 : 1} onPress={onPress} style={[styles.tile, { backgroundColor: bg }]}>
      <Text style={[styles.tileValue, { color: fg }]}>{value ?? 0}</Text>
      <Text style={[styles.tileLabel, { color: fg }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user, isHead } = useAuth();
  const insets = useSafeAreaInsets();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => DashboardAPI.get(), []);

  const c = data?.cards || {};
  const projects = data?.projects || [];
  const active = projects.filter((p) => p.status !== 'Completed');
  const updatesToday = c.todaysSiteVisits ?? 0;
  const activeCount = active.length;
  const pct = activeCount ? Math.min(100, Math.round((updatesToday / activeCount) * 100)) : 0;

  // Head: server-provided pending list. Member: their active sites not yet updated today.
  const pending = isHead
    ? (data?.pendingUpdates || [])
    : active.filter((p) => !p.updatedToday).map((p) => ({ projectId: p.id, projectName: p.name, engineerName: p.engineerName, projectType: p.projectType }));

  const Header = (
    <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.hDate}>{data?.today || ''}</Text>
        <Text style={styles.hHi}>Hi, {String(user?.name || '').split(' ')[0] || 'there'}</Text>
      </View>
      <TouchableOpacity style={styles.bell} activeOpacity={0.8} onPress={() => navigation.navigate('Notifications')}>
        <Ionicons name="notifications-outline" size={20} color={colors.white} />
      </TouchableOpacity>
    </View>
  );

  if (loading && !data) return <View style={styles.fill}>{Header}<Loader label="Loading dashboard…" /></View>;
  if (error && !data) return <View style={styles.fill}>{Header}<ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      {Header}
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={!!refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        {/* Hero: today's site updates */}
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.heroTitle}>Today's site updates</Text>
            <Text style={styles.heroMeta}>{activeCount} active site{activeCount === 1 ? '' : 's'}</Text>
          </View>
          <View style={[styles.row, { alignItems: 'flex-end', marginTop: 8 }]}>
            <Text style={styles.heroBig}>{updatesToday}</Text>
            <Text style={styles.heroOf}>of {activeCount} received</Text>
          </View>
          <View style={styles.track}><View style={[styles.trackFill, { width: `${pct}%` }]} /></View>
        </Card>

        {/* Needs attention tiles */}
        <Text style={styles.kicker}>NEEDS ATTENTION</Text>
        <View style={styles.tileRow}>
          <Tile value={c.delayedProjects} label="Delayed" fg={colors.red} bg={colors.redSoft} />
          <Tile value={c.pendingDailyUpdates} label="Pending today" fg={colors.amber} bg={colors.amberSoft} />
          <Tile value={c.materialRequirements} label="Material open" fg={colors.accent} bg={colors.accentLight} onPress={() => navigation.navigate('MaterialRequests')} />
        </View>

        {/* Projects summary row */}
        <Card style={{ marginTop: 14 }} onPress={() => navigation.navigate('Projects')}>
          <View style={styles.rowBetween}>
            <Text style={styles.sumText}>{isHead ? (c.totalProjects ?? projects.length) : activeCount} projects · {c.inProgress ?? 0} in progress</Text>
            <Text style={styles.viewAll}>View all</Text>
          </View>
        </Card>

        {/* Pending updates */}
        {pending.length > 0 ? (
          <>
            <Text style={styles.section}>Pending updates ({pending.length})</Text>
            {pending.slice(0, 8).map((p) => (
              <Card key={p.projectId} style={styles.lineCard} onPress={() => navigation.navigate('ProjectDetail', { id: p.projectId, name: p.projectName })}>
                <View style={{ flex: 1 }}>
                  <View style={styles.row}>
                    <Text style={styles.lineTitle} numberOfLines={1}>{p.projectName}</Text>
                    {p.projectType ? <View style={styles.typeTag}><Text style={styles.typeTagText}>{p.projectType}</Text></View> : null}
                  </View>
                  <Text style={styles.lineSub}>{p.engineerName || 'Unassigned'} · No update yet today</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Card>
            ))}
          </>
        ) : null}

        {/* Active sites */}
        <Text style={styles.section}>{isHead ? 'Active projects' : 'My assigned sites'}</Text>
        {active.length === 0 ? (
          <Card><Text style={styles.empty}>No active sites right now.</Text></Card>
        ) : active.slice(0, 8).map((p) => (
          <Card key={p.id} style={{ marginBottom: 10 }} onPress={() => navigation.navigate('ProjectDetail', { id: p.id, name: p.name })}>
            <View style={styles.rowBetween}>
              <Text style={styles.projName} numberOfLines={1}>{p.name}</Text>
              {p.priority ? <Badge value={p.priority} /> : null}
            </View>
            {p.location ? <Text style={styles.lineSub}><Ionicons name="location-outline" size={12} color={colors.muted} /> {p.location}</Text> : null}
            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <Badge value={p.status} />
              {p.updatedToday ? <Text style={styles.okTag}>✓ Updated today</Text> : <Text style={styles.warnTag}>Update pending</Text>}
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.navy, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'flex-end' },
  hDate: { color: '#c7d2fe', fontSize: 12.5, fontWeight: '600' },
  hHi: { color: colors.white, fontSize: 22, fontWeight: '800', marginTop: 3 },
  bell: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  heroMeta: { fontSize: 12.5, color: colors.muted },
  heroBig: { fontSize: 34, fontWeight: '900', color: colors.navy, lineHeight: 38 },
  heroOf: { fontSize: 13.5, color: colors.muted, marginLeft: 8, marginBottom: 5 },
  track: { height: 7, borderRadius: 999, backgroundColor: colors.sunk, overflow: 'hidden', marginTop: 12 },
  trackFill: { height: '100%', borderRadius: 999, backgroundColor: colors.accent },
  kicker: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 0.8, marginTop: 18, marginBottom: 9 },
  tileRow: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 12 },
  tileValue: { fontSize: 24, fontWeight: '900' },
  tileLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 3 },
  sumText: { fontSize: 14, fontWeight: '700', color: colors.text },
  viewAll: { fontSize: 13.5, fontWeight: '800', color: colors.accent },
  section: { fontSize: 15, fontWeight: '800', color: colors.navy, marginTop: 20, marginBottom: 10 },
  lineCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 9, paddingVertical: 13 },
  lineTitle: { fontSize: 14.5, fontWeight: '800', color: colors.text },
  typeTag: { backgroundColor: colors.accentLight, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginLeft: 8 },
  typeTagText: { fontSize: 10.5, fontWeight: '800', color: colors.accentDark },
  lineSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  projName: { fontSize: 15.5, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 },
  okTag: { color: colors.green, fontSize: 12, fontWeight: '700' },
  warnTag: { color: colors.amber, fontSize: 12, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 10 },
});
