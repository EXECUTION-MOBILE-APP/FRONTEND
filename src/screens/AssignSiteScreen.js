// Assign new site (Execution Head) — Figma layout. Creates a project and assigns an engineer
// through the existing /projects create API (same as the web "Assign site"). No new workflow.
import React, { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { ProjectsAPI, UsersAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Chips, colors } from '../components/ui';
import { radius } from '../theme';

const PROJECT_TYPES = ['PEB', 'Mangalore Tile Roofing', 'Glass Roofing', 'Tensile', 'Residential', 'Other'];

export default function AssignSiteScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState('PEB');
  const [client, setClient] = useState('');
  const [location, setLocation] = useState('');
  const [engineerId, setEngineerId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [scope, setScope] = useState('');
  const [members, setMembers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { UsersAPI.list().then((u) => setMembers((Array.isArray(u) ? u : (u?.users || [])).filter((m) => m.role === 'engineer' && m.active !== false))).catch(() => {}); }, []);

  const submit = async () => {
    setErr('');
    if (!name.trim()) { setErr('Enter the project name.'); return; }
    setBusy(true);
    try {
      await ProjectsAPI.create({
        name: name.trim(), client: client.trim(), location: location.trim(),
        startDate: startDate.trim(), expectedDate: expectedDate.trim(), scope: scope.trim(),
        engineerId: engineerId || undefined, projectType, priority: 'Medium',
      });
      Alert.alert('Site assigned', 'The project was created and assigned.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { setErr(e.message || 'Could not assign the site.'); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>
        <Card>
          <Field label="Project name" required><Input value={name} onChangeText={setName} placeholder="Enter project name" /></Field>
          <Field label="Project type"><Chips options={PROJECT_TYPES} value={projectType} onToggle={setProjectType} /></Field>
          <Field label="Client name"><Input value={client} onChangeText={setClient} placeholder="Enter client name" /></Field>
          <Field label="Site location"><Input value={location} onChangeText={setLocation} placeholder="Enter site address" /></Field>
          <Field label="Site engineer">
            <View style={styles.pickWrap}>
              {members.length === 0 ? <Text style={styles.muted}>No engineers found.</Text> : members.map((m) => (
                <TouchableOpacity key={m.id} onPress={() => setEngineerId(engineerId === m.id ? '' : m.id)} style={[styles.pick, engineerId === m.id && styles.pickOn]}>
                  <Text style={[styles.pickText, engineerId === m.id && { color: colors.white }]} numberOfLines={1}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Start date"><Input value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Target date"><Input value={expectedDate} onChangeText={setExpectedDate} placeholder="YYYY-MM-DD" /></Field></View>
          </View>
          <Field label="Scope of work (optional)"><Input value={scope} onChangeText={setScope} placeholder="Notes for the engineer" multiline /></Field>
        </Card>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Assign site" icon="add-circle" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  muted: { color: colors.muted, fontSize: 13 },
  pickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, maxWidth: 220 },
  pickOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  pickText: { fontSize: 13, fontWeight: '600', color: colors.text },
  row2: { flexDirection: 'row', gap: 12 },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
