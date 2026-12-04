// Daily Report detail — full update with its site photos. Photos are streamed from the
// backend with the auth token (same URL the web portal uses), tap to view full-screen.
import React, { useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Modal, Dimensions, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { ReportsAPI } from '../api/endpoints';
import { photoUrl } from '../api/client';
import { Card, Loader, ErrorView, Badge, KeyVal, SectionTitle, RefreshScroll, colors } from '../components/ui';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '—');
const W = Dimensions.get('window').width;
const THUMB = (W - 16 * 2 - 10 * 2) / 3;   // 3-up grid inside 16px page padding, 10px gaps

export default function ReportDetailScreen({ route, navigation }) {
  // `seed` is the full update the project screen already loaded. We render from it so the
  // detail always shows even when /reports/:id is restricted to another engineer (404).
  const { id, title, report: seed } = route.params || {};
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => ReportsAPI.get(id), [id]);
  const [viewer, setViewer] = useState(null);   // full-screen photo uri

  useLayoutEffect(() => { navigation.setOptions({ title: title || 'Daily Update' }); }, [navigation, title]);

  if (loading && !data && !seed) return <View style={styles.fill}><Loader label="Loading update…" /></View>;
  if (error && !data && !seed) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  const r = data?.report || data || seed || {};
  const rid = r._id || r.id || id;
  const photos = Array.isArray(r.photos) ? r.photos : [];
  const todayActs = Array.isArray(r.todayActivities) ? r.todayActivities : [];
  const tmrActs = Array.isArray(r.tomorrowActivities) ? r.tomorrowActivities : [];

  return (
    <View style={styles.fill}>
      <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
        <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.accent }}>
          <View style={styles.rowBetween}>
            <Text style={styles.proj} numberOfLines={2}>{r.projectName}</Text>
            {r.projectStatus ? <Badge value={r.projectStatus} /> : null}
          </View>
          <Text style={styles.sub}><Ionicons name="person-outline" size={12} color={colors.muted} /> {r.engineerName} · {fmt(r.reportDate || r.createdAt)}</Text>
          {r.siteLocation ? <Text style={styles.sub}><Ionicons name="location-outline" size={12} color={colors.muted} /> {r.siteLocation}</Text> : null}
        </Card>

        <Card style={{ marginTop: 14 }}>
          <SectionTitle>Today's work</SectionTitle>
          {todayActs.length ? <View style={styles.chips}>{todayActs.map((a) => <View key={a} style={styles.chip}><Text style={styles.chipText}>{a}</Text></View>)}</View> : null}
          {(r.todayProgress || r.workCompleted) ? <Text style={styles.body}>{r.todayProgress || r.workCompleted}</Text> : (!todayActs.length ? <Text style={styles.muted}>—</Text> : null)}
        </Card>

        {(tmrActs.length || r.tomorrowPlan) ? (
          <Card style={{ marginTop: 14 }}>
            <SectionTitle>Tomorrow's plan</SectionTitle>
            {tmrActs.length ? <View style={styles.chips}>{tmrActs.map((a) => <View key={a} style={styles.chip}><Text style={styles.chipText}>{a}</Text></View>)}</View> : null}
            {r.tomorrowPlan ? <Text style={styles.body}>{r.tomorrowPlan}</Text> : null}
          </Card>
        ) : null}

        {(r.materialRequired || r.remarks || r.issues) ? (
          <Card style={{ marginTop: 14 }}>
            <SectionTitle>Notes</SectionTitle>
            {r.materialRequired ? <KeyVal label="Material needed" value={`${r.materialRequired}${r.materialStatus ? ` · ${r.materialStatus}` : ''}`} /> : null}
            {r.issues ? <KeyVal label="Issues" value={r.issues} /> : null}
            {r.remarks ? <KeyVal label="Remarks" value={r.remarks} /> : null}
          </Card>
        ) : null}

        <View style={{ marginTop: 18 }}>
          <SectionTitle>Site photos ({photos.length})</SectionTitle>
          {photos.length === 0 ? (
            <Card><Text style={styles.muted}>No photos attached to this update.</Text></Card>
          ) : (
            <View style={styles.grid}>
              {photos.map((ph) => {
                const uri = photoUrl(rid, ph.id || ph.fileId);
                return (
                  <TouchableOpacity key={ph.id || ph.fileId} activeOpacity={0.85} onPress={() => setViewer(uri)}>
                    <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </RefreshScroll>

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <View style={styles.viewer}>
          <TouchableOpacity style={styles.viewerClose} onPress={() => setViewer(null)}><Ionicons name="close" size={28} color={colors.white} /></TouchableOpacity>
          {viewer ? <Image source={{ uri: viewer }} style={styles.viewerImg} resizeMode="contain" /> : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  proj: { fontSize: 16.5, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  body: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 8 },
  muted: { color: colors.muted, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { backgroundColor: colors.accentLight, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 4 },
  chipText: { fontSize: 11.5, color: colors.accentDark, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { width: THUMB, height: THUMB, borderRadius: 12, backgroundColor: colors.sunk },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center' },
  viewerClose: { position: 'absolute', top: 44, right: 20, zIndex: 2, padding: 6 },
  viewerImg: { width: W, height: '82%' },
});
