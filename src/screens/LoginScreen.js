// Login — mirrors the web portal: pick a role (Execution Head / Execution Team), then
// enter username / Employee ID and password. Uses the same /auth/login endpoint.
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { Button, colors } from '../components/ui';
import { radius, spacing } from '../theme';

const ROLES = [
  { key: 'engineer', label: 'Execution Team', icon: 'hammer-outline' },
  { key: 'head', label: 'Execution Head', icon: 'shield-checkmark-outline' },
];

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [role, setRole] = useState('engineer');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    setErr('');
    if (!username.trim() || !password) { setErr('Enter your username / Employee ID and password.'); return; }
    setBusy(true);
    try { await login(username, password, role); }
    catch (e) { setErr(e.message || 'Login failed.'); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: colors.navy }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.xl, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.brandWrap}>
          <Image source={require('../../assets/logo-light.png')} style={styles.logoImg} resizeMode="contain" />
          <Text style={styles.brandTitle}>Execution App</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>I am logging in as</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => {
              const on = role === r.key;
              return (
                <TouchableOpacity key={r.key} style={[styles.role, on && styles.roleOn]} onPress={() => setRole(r.key)} activeOpacity={0.85}>
                  <Ionicons name={r.icon} size={18} color={on ? colors.white : colors.accentDark} />
                  <Text style={[styles.roleText, on && { color: colors.white }]}>{r.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Username / Employee ID</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="e.g. ramesh or EMP-012"
            placeholderTextColor={colors.muted}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.pwWrap}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0, borderWidth: 0 }]}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              placeholder="Your password"
              placeholderTextColor={colors.muted}
              onSubmitEditing={submit}
            />
            <TouchableOpacity onPress={() => setShow((s) => !s)} style={{ padding: 10 }}>
              <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {err ? <Text style={styles.err}>{err}</Text> : null}

          <Button title="Log in" icon="log-in-outline" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
        </View>

        <Text style={styles.foot}>Use the same login as the web Execution Portal.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  brandWrap: { alignItems: 'center', marginBottom: 26 },
  logoImg: { width: 250, height: 62, marginBottom: 10 },
  brandTitle: { color: colors.white, fontSize: 30, fontWeight: '900', marginTop: 4, letterSpacing: 0.5 },
  sub: { color: '#c7d2fe', fontSize: 14, marginTop: 2, letterSpacing: 0.3 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl },
  label: { fontSize: 12.5, fontWeight: '700', color: colors.muted, marginBottom: 7, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.4 },
  roleRow: { flexDirection: 'row', gap: 10 },
  role: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card },
  roleOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  roleText: { fontSize: 13.5, fontWeight: '700', color: colors.accentDark },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text, backgroundColor: colors.card, marginBottom: 4 },
  pwWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.card },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
  foot: { color: '#a5b4fc', fontSize: 12, textAlign: 'center', marginTop: 22 },
});
