// In-app notifications — assignments, task changes, daily-update status, material approvals.
// Reads the same /notifications feed the web portal uses. (Push delivery is phase 2.)
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '../hooks';
import { NotificationsAPI } from '../api/endpoints';
import { Loader, ErrorView, EmptyState, RefreshScroll, colors } from '../components/ui';
import { radius } from '../theme';

const ICON = {
  project: 'business-outline', task: 'checkbox-outline', schedule: 'calendar-outline',
  material: 'cube-outline', report: 'document-text-outline', design: 'color-palette-outline',
};
const ago = (d) => {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function NotificationsScreen({ navigation }) {
  const { data, loading, error, refreshing, refresh, reload, setData } = useApi(() => NotificationsAPI.list(), []);
  const list = Array.isArray(data) ? data : (data?.items || data?.notifications || []);
  const unread = list.filter((n) => !n.read).length;

  const open = async (n) => {
    if (!n.read) { try { await NotificationsAPI.read(n.id || n._id); setData((prev) => { const arr = Array.isArray(prev) ? prev : (prev?.items || prev?.notifications || []); const mapped = arr.map((x) => ((x.id || x._id) === (n.id || n._id) ? { ...x, read: true } : x)); return Array.isArray(prev) ? mapped : { ...prev, items: mapped }; }); } catch { /* ignore */ } }
    const pid = n.projectId || n.data?.projectId;
    if (pid) navigation.navigate('ProjectDetail', { id: pid, name: n.projectName || 'Project' });
  };
  const markAll = async () => { try { await NotificationsAPI.readAll(); reload(); } catch (e) { Alert.alert('Could not update', e.message || ''); } };

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading notifications…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <View style={styles.fill}>
      {unread > 0 ? (
        <View style={styles.bar}>
          <Text style={styles.barText}>{unread} unread</Text>
          <TouchableOpacity onPress={markAll}><Text style={styles.markAll}>Mark all read</Text></TouchableOpacity>
        </View>
      ) : null}
      <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
        {list.length === 0 ? (
          <EmptyState icon="notifications-off-outline" title="No notifications" subtitle="You're all caught up." />
        ) : list.map((n) => (
          <TouchableOpacity key={n.id || n._id} activeOpacity={0.7} onPress={() => open(n)} style={[styles.item, !n.read && styles.unread]}>
            <View style={[styles.icon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name={ICON[n.type] || 'notifications-outline'} size={17} color={colors.accentDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={2}>{n.title || 'Notification'}</Text>
              {n.message || n.body ? <Text style={styles.msg} numberOfLines={3}>{n.message || n.body}</Text> : null}
              <Text style={styles.time}>{ago(n.createdAt)}</Text>
            </View>
            {!n.read ? <View style={styles.dot} /> : null}
          </TouchableOpacity>
        ))}
      </RefreshScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.line },
  barText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  markAll: { color: colors.accentDark, fontSize: 13, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  unread: { backgroundColor: '#fbfbff', borderColor: '#e0e7ff' },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  msg: { fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 18 },
  time: { fontSize: 11.5, color: colors.muted, marginTop: 6 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent, marginTop: 4 },
});
