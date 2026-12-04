// Raise a Design Request to the Design team — same fields as the web portal's
// "New Design Request" form: Project Name, Client/Customer, Project Type, Priority,
// Design Requirement, Additional Details, Due Date, Handover/Project Ref, reference files.
import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { DesignRequestsAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Chips, colors } from '../components/ui';
import { radius } from '../theme';

const PROJECT_TYPES = ['PEB', 'Mangalore Tile Roofing', 'Glass Roofing', 'Tensile', 'Residential', 'Other'];
const PRIORITIES = ['Low', 'Normal', 'Medium', 'High', 'Urgent'];
const MAX = 12 * 1024 * 1024;   // backend attachment cap

export default function NewDesignRequestScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [projectName, setProjectName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [projectType, setProjectType] = useState('PEB');
  const [priority, setPriority] = useState('Medium');
  const [requirement, setRequirement] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [handoverRef, setHandoverRef] = useState('');
  const [files, setFiles] = useState([]);   // { uri, name, size, mimeType }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pickFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
      if (res.canceled) return;
      const picked = res.assets || [];
      const tooBig = picked.find((a) => (a.size || 0) > MAX);
      if (tooBig) { setErr(`"${tooBig.name}" is larger than 12 MB.`); return; }
      setErr('');
      setFiles((prev) => [...prev, ...picked]);
    } catch { setErr('Could not open the file picker.'); }
  };
  const removeFile = (uri) => setFiles((prev) => prev.filter((f) => f.uri !== uri));

  const submit = async () => {
    setErr('');
    if (!projectName.trim()) { setErr('Enter the project name.'); return; }
    if (!requirement.trim() && !description.trim()) { setErr('Describe the design requirement.'); return; }
    setBusy(true);
    try {
      const res = await DesignRequestsAPI.create({
        projectName: projectName.trim(), customerName: customerName.trim(),
        projectType, priority, requirement: requirement.trim(), description: description.trim(),
        dueDate: dueDate.trim(), handoverRef: handoverRef.trim(),
      });
      const id = res?.request?.id;
      // Upload reference files (same as the web "Attach reference files"), best-effort.
      let failed = 0;
      if (id && files.length) {
        for (const f of files) {
          try {
            const dataBase64 = await FileSystem.readAsStringAsync(f.uri, { encoding: FileSystem.EncodingType.Base64 });
            await DesignRequestsAPI.attach(id, { name: f.name, type: f.mimeType || 'application/octet-stream', size: f.size || 0, dataBase64 });
          } catch { failed += 1; }
        }
      }
      const note = failed ? `Request sent, but ${failed} file(s) could not be attached.` : 'Design request sent to the Design team.';
      Alert.alert('Raised', note, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { setErr(e.message || 'Could not raise the request.'); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>
        <Card>
          <Field label="Project Name" required><Input value={projectName} onChangeText={setProjectName} placeholder="e.g. Sree Brindaavan PEB" /></Field>
          <Field label="Client / Customer"><Input value={customerName} onChangeText={setCustomerName} placeholder="Client name" /></Field>
          <Field label="Project Type"><Chips options={PROJECT_TYPES} value={projectType} onToggle={setProjectType} /></Field>
          <Field label="Priority"><Chips options={PRIORITIES} value={priority} onToggle={setPriority} /></Field>
          <Field label="Design Requirement" required><Input value={requirement} onChangeText={setRequirement} placeholder="e.g. 2D + 3D structural drawings, BOQ" multiline /></Field>
          <Field label="Additional Details"><Input value={description} onChangeText={setDescription} placeholder="Any extra context for the Design team" multiline /></Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Due Date"><Input value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Handover / Project Ref"><Input value={handoverRef} onChangeText={setHandoverRef} placeholder="e.g. HO-2026-003" /></Field></View>
          </View>

          <Field label="Reference files">
            <TouchableOpacity style={styles.attach} activeOpacity={0.7} onPress={pickFiles}>
              <Ionicons name="attach" size={18} color={colors.accentDark} />
              <Text style={styles.attachText}>Attach reference files</Text>
            </TouchableOpacity>
            {files.map((f) => (
              <View key={f.uri} style={styles.fileRow}>
                <Ionicons name="document-outline" size={15} color={colors.muted} />
                <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
                <TouchableOpacity onPress={() => removeFile(f.uri)}><Ionicons name="close-circle" size={18} color={colors.muted} /></TouchableOpacity>
              </View>
            ))}
          </Field>
        </Card>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Submit to Design Team" icon="color-palette" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  row2: { flexDirection: 'row', gap: 12 },
  attach: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: colors.card },
  attachText: { fontSize: 13.5, fontWeight: '700', color: colors.accentDark },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, backgroundColor: colors.sunk, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 8 },
  fileName: { flex: 1, fontSize: 12.5, color: colors.text },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
