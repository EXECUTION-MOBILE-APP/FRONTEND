// Add a Team Member / Login (Execution Head). Creates the user and shows the generated
// credentials once so the Head can share them. Same /users API as the web portal.
import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UsersAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Chips, colors } from '../components/ui';

export default function NewTeamMemberScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState('Execution Team');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [created, setCreated] = useState(null);   // { username, employeeId, password }

  const submit = async () => {
    setErr('');
    if (!name.trim()) { setErr('Enter the name.'); return; }
    if (!username.trim()) { setErr('Enter a username.'); return; }
    setBusy(true);
    try {
      const r = await UsersAPI.create({
        name: name.trim(), username: username.trim(), employeeId: employeeId.trim(), phone: phone.trim(),
        email: email.trim(), designation: designation.trim(), role: role === 'Execution Head' ? 'head' : 'engineer',
        password: password.trim() || undefined,
      });
      setCreated(r.credentials || { username: username.trim(), employeeId: employeeId.trim(), password: password.trim() || '(set by system)' });
    } catch (e) { setErr(e.message || 'Could not create the member.'); }
    finally { setBusy(false); }
  };

  if (created) {
    return (
      <View style={styles.fill}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
            <View style={styles.ok}><Ionicons name="checkmark" size={30} color={colors.white} /></View>
            <Text style={styles.okTitle}>Member created</Text>
            <Text style={styles.okSub}>Share these credentials with {name.trim()}. They won't be shown again.</Text>
          </Card>
          <Card style={{ marginTop: 14 }}>
            <Cred label="Username" value={created.username} />
            {created.employeeId ? <Cred label="Employee ID" value={created.employeeId} /> : null}
            <Cred label="Password" value={created.password} />
          </Card>
          <Button title="Done" icon="checkmark" onPress={() => navigation.goBack()} style={{ marginTop: 16 }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>
        <Card>
          <Field label="Full name" required><Input value={name} onChangeText={setName} placeholder="e.g. Mugesh Kumar" /></Field>
          <Field label="Username" required hint="Letters, numbers, dot, dash, underscore or email"><Input value={username} onChangeText={setUsername} placeholder="e.g. mugesh" autoCapitalize="none" /></Field>
          <Field label="Role"><Chips options={['Execution Team', 'Execution Head']} value={role} onToggle={(v) => setRole(v)} /></Field>
          <Field label="Employee ID"><Input value={employeeId} onChangeText={setEmployeeId} placeholder="e.g. EMP-012" autoCapitalize="characters" /></Field>
          <Field label="Designation"><Input value={designation} onChangeText={setDesignation} placeholder="e.g. Site Engineer" /></Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Phone"><Input value={phone} onChangeText={setPhone} placeholder="Mobile" keyboardType="phone-pad" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Email"><Input value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" /></Field></View>
          </View>
          <Field label="Password" hint="Leave blank to auto-generate a strong password"><Input value={password} onChangeText={setPassword} placeholder="Min 8 characters" /></Field>
        </Card>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Create login" icon="person-add" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Cred({ label, value }) {
  const copy = () => Alert.alert(label, String(value));
  return (
    <TouchableOpacity style={styles.cred} onPress={copy} activeOpacity={0.7}>
      <View style={{ flex: 1 }}>
        <Text style={styles.credLabel}>{label}</Text>
        <Text style={styles.credValue}>{value}</Text>
      </View>
      <Ionicons name="eye-outline" size={18} color={colors.muted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  row2: { flexDirection: 'row', gap: 12 },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
  ok: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  okTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  okSub: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  cred: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  credLabel: { fontSize: 12, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  credValue: { fontSize: 16, color: colors.text, fontWeight: '700', marginTop: 3 },
});
