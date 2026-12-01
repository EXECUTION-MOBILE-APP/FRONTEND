// Handover detail — full Sales handover; the Execution Head can Accept (creates the project)
// or Reject (reason required). Mirrors the web review action.
import React, { useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../hooks';
import { HandoversAPI } from '../api/endpoints';
import { Card, Loader, ErrorView, Badge, KeyVal, SectionTitle, Button, Input, RefreshScroll, colors } from '../components/ui';

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export default function HandoverDetailScreen({ route, navigation }) {
  const { id, ref } = route.params || {};
  const { isHead } = useAuth();
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => HandoversAPI.get(id), [id]);
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => { navigation.setOptions({ title: ref || 'Handover' }); }, [navigation, ref]);

  const h = data?.handover || {};
  const det = h.details || {}, sc = h.scope || {}, pr = h.pricing || {};
  const pending = ['Submitted', 'Under Review'].includes(h.status);

  const accept = async () => {
    setBusy(true);
    try { const r = await HandoversAPI.review(id, 'accept'); Alert.alert('Accepted', 'Project created from this handover.', [{ text: 'OK', onPress: () => navigation.goBack() }]); }
    catch (e) { Alert.alert('Could not accept', e.message || ''); } finally { setBusy(false); }
  };
  const doReject = async () => {
    if (!reason.trim()) { Alert.alert('Reason needed', 'Please give a reason for rejecting.'); return; }
    setBusy(true);
    try { await HandoversAPI.review(id, 'reject', reason.trim()); Alert.alert('Rejected', 'Sent back to Sales.', [{ text: 'OK', onPress: () => navigation.goBack() }]); }
    catch (e) { Alert.alert('Could not reject', e.message || ''); } finally { setBusy(false); }
  };

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading handover…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.ref}>{h.ref}</Text>
          <Badge value={h.status} />
        </View>
        <Text style={styles.proj}>{h.projectName || sc.typeOfProject || '—'}</Text>
        <View style={{ marginTop: 10 }}>
          <KeyVal label="Client" value={det.clientName || h.clientName} />
          <KeyVal label="Project value" value={pr.quotedPrice || h.projectValue ? inr(pr.quotedPrice || h.projectValue) : '—'} />
          <KeyVal label="Location" value={det.projectLocation} />
          <KeyVal label="From (Sales)" value={h.createdBy?.name} />
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <SectionTitle>Client details</SectionTitle>
        <KeyVal label="Billing name" value={det.billingName} />
        <KeyVal label="Mobile" value={det.mobileNumber} />
        <KeyVal label="Email / WhatsApp" value={det.emailWhatsapp} />
        <KeyVal label="GST" value={det.gstNumber} />
        <KeyVal label="Site address" value={det.siteAddress} />
      </Card>

      <Card style={{ marginTop: 14 }}>
        <SectionTitle>Scope</SectionTitle>
        <KeyVal label="Type" value={sc.typeOfProject} />
        <KeyVal label="Size / Area" value={sc.projectSizeArea} />
        <KeyVal label="Dimensions" value={(sc.length || sc.width) ? `${sc.length || '—'} × ${sc.width || '—'} ${sc.unit || 'ft'}` : '—'} />
        <KeyVal label="Attachments" value={String(h.attachmentCount || (h.attachments || []).length || 0)} />
      </Card>

      {isHead && pending ? (
        <Card style={{ marginTop: 14 }}>
          <SectionTitle>Review</SectionTitle>
          {!reject ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <View style={{ flex: 1 }}><Button title="Reject" icon="close-circle-outline" variant="danger" onPress={() => setReject(true)} disabled={busy} /></View>
              <View style={{ flex: 1.3 }}><Button title="Accept & create project" icon="checkmark-circle-outline" onPress={accept} loading={busy} /></View>
            </View>
          ) : (
            <>
              <Input value={reason} onChangeText={setReason} placeholder="Reason for rejection (sent to Sales)" multiline autoFocus />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <View style={{ flex: 1 }}><Button title="Cancel" variant="outline" onPress={() => { setReject(false); setReason(''); }} disabled={busy} /></View>
                <View style={{ flex: 1 }}><Button title="Confirm reject" variant="danger" onPress={doReject} loading={busy} /></View>
              </View>
            </>
          )}
        </Card>
      ) : !isHead && pending ? (
        <Card style={{ marginTop: 14 }}><Text style={styles.note}>Only the Execution Head can accept or reject handovers.</Text></Card>
      ) : null}

      {Array.isArray(data?.activity) && data.activity.length > 0 ? (
        <View style={{ marginTop: 14 }}>
          <SectionTitle>History</SectionTitle>
          {data.activity.slice().reverse().map((a, i) => (
            <Card key={a.id || i} style={{ marginBottom: 8 }}>
              <Text style={styles.histTitle}>{a.toStatus || a.type}{a.fromStatus ? ` (from ${a.fromStatus})` : ''}</Text>
              {a.message ? <Text style={styles.sub}>{a.message}</Text> : null}
              <Text style={styles.sub}>{a.by?.name || ''}</Text>
            </Card>
          ))}
        </View>
      ) : null}
    </RefreshScroll>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ref: { fontSize: 17, fontWeight: '800', color: colors.navy },
  proj: { fontSize: 14.5, fontWeight: '600', color: colors.text, marginTop: 6 },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  note: { color: colors.muted, fontSize: 13 },
  histTitle: { fontSize: 13.5, fontWeight: '700', color: colors.text },
});
