// Raise a Material Request — same fields as the web form.
import React, { useMemo, useState, useLayoutEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useApi } from '../hooks';
import { ProjectsAPI, MaterialsAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Chips, Loader, colors } from '../components/ui';
import { MATERIAL_CATEGORIES } from '../constants';
import { radius } from '../theme';

export default function NewMaterialScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const preProject = route.params?.projectId;
  const { data: projects, loading } = useApi(() => ProjectsAPI.list(), []);
  const list = useMemo(() => (Array.isArray(projects) ? projects : []), [projects]);

  const [projectId, setProjectId] = useState(preProject || '');
  const [material, setMaterial] = useState('');
  const [spec, setSpec] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useLayoutEffect(() => { navigation.setOptions({ title: 'Request Material' }); }, [navigation]);

  const submit = async () => {
    setErr('');
    if (!projectId) { setErr('Select a project.'); return; }
    if (!material.trim()) { setErr('Enter the material / item name.'); return; }
    setBusy(true);
    try {
      await MaterialsAPI.create({ projectId, material: material.trim(), spec: spec.trim(), qty: Number(qty) || 0, unit: unit.trim(), category, neededBy: neededBy.trim(), notes: notes.trim() });
      Alert.alert('Requested', 'Material request raised.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { setErr(e.message || 'Could not raise the request.'); }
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
          <Field label="Material / Item" required><Input value={material} onChangeText={setMaterial} placeholder="e.g. GI Sheet 0.5mm" /></Field>
          <Field label="Specification"><Input value={spec} onChangeText={setSpec} placeholder="Grade, size, make…" /></Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Quantity"><Input value={qty} onChangeText={setQty} placeholder="0" keyboardType="numeric" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Unit"><Input value={unit} onChangeText={setUnit} placeholder="Nos / kg / m" /></Field></View>
          </View>
          <Field label="Category"><Chips options={MATERIAL_CATEGORIES} value={category} onToggle={(v) => setCategory(category === v ? '' : v)} /></Field>
          <Field label="Needed by (date)"><Input value={neededBy} onChangeText={setNeededBy} placeholder="YYYY-MM-DD" /></Field>
          <Field label="Notes"><Input value={notes} onChangeText={setNotes} placeholder="Any note for procurement" multiline /></Field>
        </Card>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Raise request" icon="cube" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  pickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  pickOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  pickText: { fontSize: 13, fontWeight: '600', color: colors.text },
  row2: { flexDirection: 'row', gap: 12 },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
