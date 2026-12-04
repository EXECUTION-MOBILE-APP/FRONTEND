// Share a Work Schedule with a team member (Execution Head). Mirrors the web share form.
import React, { useMemo, useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useApi } from '../hooks';
import { ProjectsAPI, WorkScheduleAPI, UsersAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Loader, colors } from '../components/ui';
import { radius } from '../theme';

export default function NewWorkScheduleScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { data: projects, loading } = useApi(() => ProjectsAPI.list(), []);
  const [members, setMembers] = useState([]);
  useEffect(() => { UsersAPI.list().then((u) => setMembers((Array.isArray(u) ? u : (u?.users || [])).filter((m) => m.role === 'engineer' && m.active !== false))).catch(() => {}); }, []);

  const list = useMemo(() => (Array.isArray(projects) ? projects : []), [projects]);
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [workDetails, setWorkDetails] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expected, setExpected] = useState('');
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    setErr('');
    if (!projectId) { setErr('Select a project.'); return; }
    if (!assigneeId) { setErr('Select a team member.'); return; }
    if (!workDetails.trim()) { setErr('Enter the work details.'); return; }
    setBusy(true);
    try {
      await WorkScheduleAPI.create({ projectId, assigneeId, workDetails: workDetails.trim(), startDate: startDate.trim(), expectedCompletionDate: expected.trim(), instructions: instructions.trim() });
      Alert.alert('Shared', 'Work schedule shared with the team member.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { setErr(e.message || 'Could not share the schedule.'); }
    finally { setBusy(false); }
  };

  if (loading && !projects) return <View style={styles.fill}><Loader label="Loading…" /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>
        <Card>
          <Field label="Project" required>
            <View style={styles.pickWrap}>
              {list.map((p) => (
                <TouchableOpacity key={p.id} onPress={() => setProjectId(p.id)} style={[styles.pick, projectId === p.id && styles.pickOn]}>
                  <Text style={[styles.pickText, projectId === p.id && { color: colors.white }]} numberOfLines={1}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
          <Field label="Team member" required>
            <View style={styles.pickWrap}>
              {members.length === 0 ? <Text style={styles.muted}>No team members found.</Text> : members.map((m) => (
                <TouchableOpacity key={m.id} onPress={() => setAssigneeId(m.id)} style={[styles.pick, assigneeId === m.id && styles.pickOn]}>
                  <Text style={[styles.pickText, assigneeId === m.id && { color: colors.white }]} numberOfLines={1}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
          <Field label="Work details" required><Input value={workDetails} onChangeText={setWorkDetails} placeholder="What work is scheduled" multiline /></Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Start date"><Input value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Completion"><Input value={expected} onChangeText={setExpected} placeholder="YYYY-MM-DD" /></Field></View>
          </View>
          <Field label="Instructions"><Input value={instructions} onChangeText={setInstructions} placeholder="Any instructions for the member" multiline /></Field>
        </Card>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Share schedule" icon="send" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  muted: { color: colors.muted, fontSize: 13 },
  pickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  pickOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  pickText: { fontSize: 13, fontWeight: '600', color: colors.text },
  row2: { flexDirection: 'row', gap: 12 },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
