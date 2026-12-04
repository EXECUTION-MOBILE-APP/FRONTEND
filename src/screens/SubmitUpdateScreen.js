// Submit Daily Update — mirrors the web portal: pick a site, choose today's & tomorrow's work
// activities (the fixed list), progress, status, material need, remarks, and attach site photos.
import React, { useMemo, useState, useLayoutEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApi } from '../hooks';
import { ProjectsAPI, ReportsAPI } from '../api/endpoints';
import { Card, Button, Field, Input, Chips, Select, Loader, colors } from '../components/ui';
import { WORK_ACTIVITIES, PROJECT_STATUSES, MATERIAL_CATEGORIES, MATERIAL_STATUSES } from '../constants';
import { radius } from '../theme';

export default function SubmitUpdateScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const preProject = route.params?.projectId;
  const { data: projects, loading } = useApi(() => ProjectsAPI.list(), []);
  const list = useMemo(() => (Array.isArray(projects) ? projects.filter((p) => p.status !== 'Completed') : []), [projects]);
  const siteNames = useMemo(() => list.map((p) => p.name), [list]);

  const [projectId, setProjectId] = useState(preProject || '');
  const [today, setToday] = useState([]);
  const [tomorrow, setTomorrow] = useState([]);
  const [todayProgress, setTodayProgress] = useState('');
  const [workCompleted, setWorkCompleted] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [issues, setIssues] = useState('');
  const [status, setStatus] = useState('');
  const [matReq, setMatReq] = useState(false);
  const [material, setMaterial] = useState('');
  const [matCat, setMatCat] = useState('');
  const [matStatus, setMatStatus] = useState('Required');
  const [remarks, setRemarks] = useState('');
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useLayoutEffect(() => { navigation.setOptions({ title: 'Submit Daily Update' }); }, [navigation]);

  const toggle = (arr, setArr, v) => setArr(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const addPhotos = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow photo access to attach site photos.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, quality: 0.6, selectionLimit: 20 });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets].slice(0, 20));
  };
  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow camera access to take a site photo.'); return; }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets].slice(0, 20));
  };
  const removePhoto = (uri) => setPhotos((p) => p.filter((x) => x.uri !== uri));

  const submit = async () => {
    setErr('');
    if (!projectId) { setErr('Select a site / project.'); return; }
    if (today.length === 0 && !todayProgress.trim()) { setErr("Select today's work activity or describe today's progress."); return; }
    if (matReq && !material.trim()) { setErr('Enter the material needed, or turn off "Material required".'); return; }
    setBusy(true);
    try {
      const fields = {
        projectId,
        todayActivities: today,
        tomorrowActivities: tomorrow,
        todayProgress: todayProgress.trim(),
        workCompleted: workCompleted.trim(),
        tomorrowPlan: tomorrowPlan.trim(),
        projectStatus: status || '',
        materialRequired: matReq ? material.trim() : '',
        materialStatus: matReq ? matStatus : '',
        issues: issues.trim(),
        remarks: remarks.trim(),
      };
      await ReportsAPI.submit({ fields, photos: photos.map((a) => ({ uri: a.uri, type: a.mimeType || 'image/jpeg', fileName: a.fileName || `photo_${Date.now()}.jpg` })) });
      Alert.alert('Submitted', 'Your daily update was submitted.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { setErr(e.message || 'Could not submit the update.'); }
    finally { setBusy(false); }
  };

  if (loading && !projects) return <View style={styles.fill}><Loader label="Loading sites…" /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>
        <Card>
          <Field label="Site / Project" required>
            <Select
              options={siteNames}
              value={(list.find((p) => p.id === projectId) || {}).name || ''}
              onChange={(nm) => setProjectId((list.find((p) => p.name === nm) || {}).id || '')}
              placeholder={list.length ? 'Select a site' : 'No active sites assigned'}
            />
          </Field>
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Field label="Today's work" hint="Choose all that apply">
            <Select options={WORK_ACTIVITIES} value={today} onChange={setToday} placeholder="Select today's work" multi />
          </Field>
          <Field label="Today's progress / notes">
            <Input value={todayProgress} onChangeText={setTodayProgress} placeholder="What was done on site today" multiline />
          </Field>
          <Field label="Work completed today">
            <Input value={workCompleted} onChangeText={setWorkCompleted} placeholder="Work finished / milestones reached" multiline />
          </Field>
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Field label="Tomorrow's plan">
            <Select options={WORK_ACTIVITIES} value={tomorrow} onChange={setTomorrow} placeholder="Select tomorrow's work" multi />
          </Field>
          <Field label="Tomorrow's notes">
            <Input value={tomorrowPlan} onChangeText={setTomorrowPlan} placeholder="Plan for tomorrow" multiline />
          </Field>
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Field label="Project status (optional)">
            <Select options={PROJECT_STATUSES} value={status} onChange={setStatus} placeholder="Select status" />
          </Field>
          <TouchableOpacity style={styles.toggleRow} onPress={() => setMatReq((v) => !v)}>
            <Ionicons name={matReq ? 'checkbox' : 'square-outline'} size={22} color={matReq ? colors.accent : colors.muted} />
            <Text style={styles.toggleText}>Material required for this site</Text>
          </TouchableOpacity>
          {matReq ? (
            <>
              <Field label="Material needed" required>
                <Input value={material} onChangeText={setMaterial} placeholder="e.g. 20 sheets, cement bags…" />
              </Field>
              <Field label="Category">
                <Select options={MATERIAL_CATEGORIES} value={matCat} onChange={setMatCat} placeholder="Select category" />
              </Field>
              <Field label="Material status">
                <Select options={MATERIAL_STATUSES} value={matStatus} onChange={setMatStatus} placeholder="Select status" />
              </Field>
            </>
          ) : null}
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Field label="Issues or challenges">
            <Input value={issues} onChangeText={setIssues} placeholder="Any blockers, delays or problems on site" multiline />
          </Field>
          <Field label="Additional remarks">
            <Input value={remarks} onChangeText={setRemarks} placeholder="Any other notes" multiline />
          </Field>
          <Field label={`Site photos (${photos.length}/20)`}>
            <View style={styles.photoRow}>
              {photos.map((a) => (
                <View key={a.uri} style={styles.thumbWrap}>
                  <Image source={{ uri: a.uri }} style={styles.thumb} />
                  <TouchableOpacity style={styles.thumbX} onPress={() => removePhoto(a.uri)}><Ionicons name="close" size={13} color={colors.white} /></TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addPhoto} onPress={addPhotos}><Ionicons name="images-outline" size={20} color={colors.accent} /><Text style={styles.addPhotoText}>Gallery</Text></TouchableOpacity>
              <TouchableOpacity style={styles.addPhoto} onPress={takePhoto}><Ionicons name="camera-outline" size={20} color={colors.accent} /><Text style={styles.addPhotoText}>Camera</Text></TouchableOpacity>
            </View>
          </Field>
        </Card>

        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Button title="Submit update" icon="send" onPress={submit} loading={busy} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  muted: { color: colors.muted, fontSize: 13 },
  pickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, maxWidth: '100%' },
  pickOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  pickText: { fontSize: 13, fontWeight: '600', color: colors.text },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, marginTop: 4 },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.text },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 70, height: 70, borderRadius: 10, backgroundColor: colors.line },
  thumbX: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.red, borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  addPhoto: { width: 70, height: 70, borderRadius: 10, borderWidth: 1.5, borderColor: colors.line, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 2 },
  addPhotoText: { fontSize: 10.5, color: colors.accent, fontWeight: '600' },
  err: { color: colors.red, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
