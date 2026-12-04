// Shared UI primitives — mobile-sized, styled to the Tesco Execution Portal Figma design:
// 16px white cards with soft shadow, indigo #4338CA primary, clean light-bordered inputs,
// pill badges and chips. Every screen composes these, so the Figma look stays consistent.
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet, ScrollView, RefreshControl, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, shadow, shadowMd, shadowLg, statusColor } from '../theme';

export function Field({ label, required, children, hint }) {
  return (
    <View style={{ marginBottom: 15 }}>
      {label ? <Text style={styles.fieldLabel}>{label}{required ? <Text style={{ color: colors.red }}> *</Text> : null}</Text> : null}
      {children}
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

// Focus-aware text input — the border highlights in the accent colour while editing.
export function Input({ value, onChangeText, placeholder, multiline, keyboardType, onFocus, onBlur, ...rest }) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      style={[styles.input, multiline && { height: 96, textAlignVertical: 'top', paddingTop: 11 }, focus && styles.inputFocus]}
      value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor={colors.faint} multiline={multiline} keyboardType={keyboardType}
      onFocus={(e) => { setFocus(true); onFocus && onFocus(e); }}
      onBlur={(e) => { setFocus(false); onBlur && onBlur(e); }}
      {...rest}
    />
  );
}

// A row of selectable chips (single or multi select).
export function Chips({ options, value, onToggle, multi }) {
  const sel = multi ? (Array.isArray(value) ? value : []) : [value];
  return (
    <View style={styles.chipWrap}>
      {options.map((o) => {
        const on = sel.includes(o);
        return (
          <TouchableOpacity key={o} onPress={() => onToggle(o)} style={[styles.selChip, on && styles.selChipOn]} activeOpacity={0.8}>
            {multi && on ? <Ionicons name="checkmark" size={13} color={colors.white} style={{ marginRight: 4 }} /> : null}
            <Text style={[styles.selChipText, on && { color: colors.white }]}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Dropdown select — a tappable field that opens a modal list. Single or multi select.
export function Select({ value, onChange, options = [], placeholder = 'Select…', multi = false }) {
  const [open, setOpen] = useState(false);
  const sel = multi ? (Array.isArray(value) ? value : []) : (value ? [value] : []);
  const pick = (o) => {
    if (multi) { onChange(sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o]); }
    else { onChange(o); setOpen(false); }
  };
  const label = multi ? (sel.length ? `${sel.length} selected` : placeholder) : (value || placeholder);
  const empty = multi ? !sel.length : !value;
  return (
    <>
      <TouchableOpacity style={styles.select} activeOpacity={0.7} onPress={() => setOpen(true)}>
        <Text style={[styles.selectText, empty && { color: colors.faint }]} numberOfLines={1}>{label}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </TouchableOpacity>
      {multi && sel.length ? (
        <View style={[styles.chipWrap, { marginTop: 8 }]}>
          {sel.map((s) => (
            <TouchableOpacity key={s} style={styles.selTag} onPress={() => pick(s)}>
              <Text style={styles.selTagText}>{s}</Text>
              <Ionicons name="close" size={13} color={colors.white} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.selectScrim} activeOpacity={1} onPress={() => setOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.selectSheet}>
            <View style={styles.selectHead}>
              <Text style={styles.selectTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}><Text style={styles.selectDone}>{multi ? 'Done' : 'Close'}</Text></TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {options.length === 0 ? <Text style={[styles.muted, { padding: 16 }]}>No options available.</Text> : options.map((o) => {
                const on = sel.includes(o);
                return (
                  <TouchableOpacity key={o} style={styles.selectOpt} onPress={() => pick(o)}>
                    <Text style={[styles.selectOptText, on && { color: colors.accentDark, fontWeight: '800' }]} numberOfLines={2}>{o}</Text>
                    {on ? <Ionicons name="checkmark" size={18} color={colors.accent} /> : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

export function FAB({ icon = 'add', label, onPress }) {
  const insets = useSafeAreaInsets();
  return (
    <TouchableOpacity style={[styles.fab, { bottom: Math.max(insets.bottom, 10) + 14 }]} onPress={onPress} activeOpacity={0.85}>
      <Ionicons name={icon} size={20} color={colors.white} />
      {label ? <Text style={styles.fabText}>{label}</Text> : null}
    </TouchableOpacity>
  );
}

export function Card({ children, style, onPress }) {
  const inner = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? <TouchableOpacity activeOpacity={0.7} onPress={onPress}>{inner}</TouchableOpacity> : inner;
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, loading, style, small }) {
  const v = BTN[variant] || BTN.primary;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={disabled || loading ? undefined : onPress}
      style={[styles.btn, small && styles.btnSm, { backgroundColor: v.bg, borderColor: v.border }, (disabled || loading) && { opacity: 0.55 }, style]}
    >
      {loading ? <ActivityIndicator color={v.fg} size="small" /> : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={small ? 15 : 17} color={v.fg} style={{ marginRight: 7 }} /> : null}
          <Text style={[styles.btnText, small && { fontSize: 13.5 }, { color: v.fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Badge({ value, tone, dot = false }) {
  const c = tone || statusColor(value);
  if (!value && value !== 0) return null;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      {dot ? <View style={[styles.badgeDot, { backgroundColor: c.fg }]} /> : null}
      <Text style={[styles.badgeText, { color: c.fg }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ value = 0, height = 7 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <View style={[styles.progressTrack, { height }]}>
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: pct >= 100 ? colors.green : colors.accent }]} />
    </View>
  );
}

export function Loader({ label }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.accent} size="large" />
      {label ? <Text style={styles.muted}>{label}</Text> : null}
    </View>
  );
}

export function ErrorView({ error, onRetry }) {
  return (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={40} color={colors.muted} />
      <Text style={[styles.muted, { marginTop: 8, textAlign: 'center' }]}>{String(error || 'Something went wrong.')}</Text>
      {onRetry ? <Button title="Try again" icon="refresh" variant="light" small onPress={onRetry} style={{ marginTop: 14 }} /> : null}
    </View>
  );
}

export function EmptyState({ icon = 'folder-open-outline', title, subtitle }) {
  return (
    <View style={styles.center}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={34} color={colors.faint} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={[styles.muted, { textAlign: 'center', marginTop: 4 }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, right }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {right}
    </View>
  );
}

export function Row({ children, style }) { return <View style={[styles.row, style]}>{children}</View>; }

export function KeyVal({ label, value }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value || '—'}</Text>
    </View>
  );
}

// Scroll container with pull-to-refresh, used by most list screens.
export function RefreshScroll({ refreshing, onRefresh, children, contentStyle }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[{ padding: spacing.lg, paddingBottom: 40 + insets.bottom }, contentStyle]}
      refreshControl={<RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      {children}
    </ScrollView>
  );
}

const BTN = {
  primary: { bg: colors.accent, fg: colors.white, border: colors.accent },
  dark: { bg: colors.navy, fg: colors.white, border: colors.navy },
  light: { bg: colors.accentLight, fg: colors.accentDark, border: colors.accentLight },
  outline: { bg: colors.card, fg: colors.accentDark, border: colors.accent },
  danger: { bg: colors.redSoft, fg: colors.red, border: colors.redSoft },
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.lineSoft, ...shadowMd },
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  btnSm: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: radius.sm },
  btnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  progressTrack: { backgroundColor: colors.sunk, borderRadius: radius.pill, overflow: 'hidden', width: '100%' },
  progressFill: { height: '100%', borderRadius: radius.pill },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  muted: { color: colors.muted, fontSize: 13.5 },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.sunk, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.text, fontSize: 15.5, fontWeight: '800', marginTop: 14 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11, marginTop: 4 },
  section: { fontSize: 15, fontWeight: '800', color: colors.navy, letterSpacing: 0.2 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  kvLabel: { color: colors.muted, fontSize: 13, flex: 1 },
  kvValue: { color: colors.text, fontSize: 13.5, fontWeight: '700', flex: 1.4, textAlign: 'right' },
  fieldLabel: { fontSize: 12.5, fontWeight: '700', color: colors.text2, marginBottom: 7, letterSpacing: 0.1 },
  fieldHint: { fontSize: 11.5, color: colors.faint, marginTop: 5 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text, backgroundColor: colors.card },
  inputFocus: { borderColor: colors.accent, backgroundColor: '#fcfcff' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  selChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  selChipText: { fontSize: 13, fontWeight: '700', color: colors.text2 },
  fab: { position: 'absolute', right: 18, bottom: 22, backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', gap: 8, ...shadowLg },
  fabText: { color: colors.white, fontWeight: '800', fontSize: 14, letterSpacing: 0.2 },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: colors.card },
  selectText: { flex: 1, fontSize: 15, color: colors.text, marginRight: 8 },
  selTag: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  selTagText: { color: colors.white, fontSize: 12.5, fontWeight: '700' },
  selectScrim: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  selectSheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 24, maxHeight: '70%' },
  selectHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  selectTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  selectDone: { fontSize: 14, fontWeight: '800', color: colors.accentDark },
  selectOpt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  selectOptText: { flex: 1, fontSize: 14.5, color: colors.text },
});

export { styles as uiStyles, colors };
