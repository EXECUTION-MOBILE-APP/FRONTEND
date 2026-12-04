// Project Details — Figma tabbed layout (header card + Updates / Materials / Design / Details).
// All existing workflow is preserved: Head-editable status, comments & replies, Daily Tasks
// (add/assign/reassign/complete/delete), Materials (raise + BOQ), Design requests, handover
// attachments (view/download), Project History. Data from the existing /projects API.
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, Linking, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../hooks';
import { ProjectsAPI, MaterialsAPI, UsersAPI, DesignRequestsAPI } from '../api/endpoints';
import { getToken, api_base, downloadAndOpen } from '../api/client';
import { Card, Loader, ErrorView, Badge, Button, Field, Input, Chips, KeyVal, SectionTitle, RefreshScroll, colors } from '../components/ui';
import { PROJECT_STATUSES, TASK_STATUSES, MATERIAL_CATEGORIES } from '../constants';
import { radius, statusColor } from '../theme';

const fmt = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '—');
const fmtDT = (d) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? String(d).slice(0, 16).replace('T', ' ') : x.toLocaleString(); };
const inr = (n) => (n ? '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN') : '—');
const TABS = ['Updates', 'Materials', 'Design', 'Details'];

export default function ProjectDetailScreen({ route, navigation }) {
  const { id, name } = route.params || {};
  const { isHead, user } = useAuth();
  const userId = user?.id || user?._id;
  const [tab, setTab] = useState('Updates');
  const [picking, setPicking] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [members, setMembers] = useState([]);
  const { data, loading, error, refreshing, refresh, reload } = useApi(() => ProjectsAPI.get(id), [id]);

  useLayoutEffect(() => { navigation.setOptions({ title: name || 'Project' }); }, [navigation, name]);
  useEffect(() => { UsersAPI.list().then((u) => setMembers((Array.isArray(u) ? u : (u?.users || [])).filter((m) => m.role === 'engineer' && m.active !== false))).catch(() => {}); }, []);

  const p = data?.project || {};
  const comments = useMemo(() => (Array.isArray(data?.comments) ? data.comments : []), [data]);
  const reports = useMemo(() => (Array.isArray(data?.reports) ? data.reports : []), [data]);
  const tasks = Array.isArray(p.dailyTasks) ? p.dailyTasks : [];
  const atts = Array.isArray(p.handoverAttachments) ? p.handoverAttachments : [];
  const canRaiseMat = isHead || p.engineerId === userId;

  const changeStatus = async (status) => {
    setPicking(false);
    try { await ProjectsAPI.updateStatus(id, status); reload(); }
    catch (e) { Alert.alert('Could not update status', e.message || ''); }
  };
  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try { await ProjectsAPI.comment(id, text.trim()); setText(''); reload(); }
    catch (e) { Alert.alert('Could not send', e.message || ''); }
    finally { setSending(false); }
  };
  // Download WITH the auth header, then open via the system viewer / share sheet. Opening the
  // raw URL in the browser fails (the browser sends no bearer header), so we never do that.
  const openAtt = async (a) => {
    try { await downloadAndOpen(`/projects/${id}/attachments/${a.fileId}`, a.filename || a.name || 'attachment'); }
    catch (e) { Alert.alert('Could not open', e.message || 'Please try again.'); }
  };

  if (loading && !data) return <View style={styles.fill}><Loader label="Loading project…" /></View>;
  if (error && !data) return <View style={styles.fill}><ErrorView error={error} onRetry={reload} /></View>;

  return (
    <RefreshScroll refreshing={refreshing} onRefresh={refresh}>
      {/* Header card */}
      <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.accent }}>
        <View style={styles.badgeRow}>
          {p.projectType ? <View style={styles.typeTag}><Text style={styles.typeTagText}>{p.projectType}</Text></View> : null}
          {p.status ? <Badge value={p.status} /> : null}
          {p.priority ? <Badge value={p.priority} /> : null}
        </View>
        <Text style={styles.name}>{p.name || name}</Text>
        {(p.client || p.location) ? <Text style={styles.sub}>{[p.client, p.location].filter(Boolean).join(' · ')}</Text> : null}
        {p.overdue ? <Text style={styles.danger}>Past expected completion date</Text> : null}

        <View style={styles.triRow}>
          <View style={styles.tri}><Text style={styles.triLabel}>Engineer</Text><Text style={styles.triVal} numberOfLines={1}>{p.engineerName || '—'}</Text></View>
          <View style={styles.triDiv} />
          <View style={styles.tri}><Text style={styles.triLabel}>Start</Text><Text style={styles.triVal}>{fmt(p.startDate)}</Text></View>
          <View style={styles.triDiv} />
          <View style={styles.tri}><Text style={styles.triLabel}>Target</Text><Text style={styles.triVal}>{fmt(p.expectedDate)}</Text></View>
        </View>

        {isHead ? (
          <TouchableOpacity style={styles.miniBtn} onPress={() => setPicking((v) => !v)}>
            <Ionicons name="swap-horizontal-outline" size={15} color={colors.accentDark} /><Text style={styles.miniBtnText}>Change status</Text>
          </TouchableOpacity>
        ) : null}
        {picking ? (
          <View style={styles.wrapRow}>
            {PROJECT_STATUSES.map((s) => (
              <TouchableOpacity key={s} style={[styles.opt, s === p.status && styles.optOn]} onPress={() => changeStatus(s)}>
                <Text style={[styles.optText, s === p.status && { color: colors.white }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </Card>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tname) => (
          <TouchableOpacity key={tname} style={[styles.tabItem, tab === tname && styles.tabItemOn]} onPress={() => setTab(tname)}>
            <Text style={[styles.tabText, tab === tname && styles.tabTextOn]}>{tname}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab content */}
      {tab === 'Updates' ? (
        <View style={{ marginTop: 14 }}>
          {reports.length === 0 ? (
            <Card><Text style={styles.empty}>No updates submitted yet.</Text></Card>
          ) : reports.map((r) => (
            <Card key={r.id || r._id} style={{ marginBottom: 10 }} onPress={() => navigation.navigate('ReportDetail', { id: r.id || r._id, title: p.name || name, report: r })}>
              <View style={styles.rowBetween}>
                <Text style={styles.updDate}>{fmt(r.reportDate || r.createdAt)}</Text>
                {r.progressPercent != null ? <Text style={styles.updProg}>Progress {Math.round(r.progressPercent)}%</Text> : null}
              </View>
              {r.todayProgress || r.workCompleted ? <Text style={styles.updText} numberOfLines={3}>{r.todayProgress || r.workCompleted}</Text> : null}
              <Text style={styles.sub}>{r.engineerName || ''}{(r.photos || []).length ? ` · ${(r.photos || []).length} photos` : ''}{r.materialRequired ? ' · 1 material request' : ''} · tap to view</Text>
            </Card>
          ))}
        </View>
      ) : null}

      {tab === 'Materials' ? <View style={{ marginTop: 14 }}><MaterialsSection projectId={id} canRaise={canRaiseMat} /></View> : null}

      {tab === 'Design' ? <View style={{ marginTop: 14 }}><DesignSection projectId={id} projectName={p.name} navigation={navigation} /></View> : null}

      {tab === 'Details' ? (
        <View style={{ marginTop: 14 }}>
          <Card>
            <SectionTitle>Overview</SectionTitle>
            <KeyVal label="Priority" value={p.priority} />
            <KeyVal label="Total value" value={inr(p.projectValue)} />
            <KeyVal label="Start date" value={fmt(p.startDate)} />
            <KeyVal label="Expected completion" value={fmt(p.expectedDate)} />
            <KeyVal label="Total updates" value={String(p.reportCount ?? reports.length)} />
            {p.handoverRef ? <KeyVal label="From Sales handover" value={p.handoverRef} /> : null}
            {p.assignedAt ? <KeyVal label="Assigned on" value={fmt(p.assignedAt)} /> : null}
          </Card>

          <Card style={{ marginTop: 14 }}>
            <SectionTitle>Scope of Work</SectionTitle>
            <Text style={p.scope ? styles.block : styles.muted}>{p.scope || 'Not specified'}</Text>
            <View style={styles.hr} />
            <SectionTitle>Work Instructions</SectionTitle>
            <Text style={p.instructions ? styles.block : styles.muted}>{p.instructions || 'No instructions'}</Text>
          </Card>

          {atts.length ? (
            <Card style={{ marginTop: 14 }}>
              <SectionTitle>Handover Attachments</SectionTitle>
              {atts.map((a) => (
                <View key={a.fileId} style={styles.attRow}>
                  <View style={styles.attIc}><Ionicons name="document-text-outline" size={18} color={colors.accentDark} /></View>
                  <Text style={styles.attName} numberOfLines={1}>{a.filename}</Text>
                  <TouchableOpacity style={styles.dl} onPress={() => openAtt(a)}><Ionicons name="eye-outline" size={15} color={colors.accentDark} /><Text style={styles.dlText}>View</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.dl} onPress={() => openAtt(a)}><Ionicons name="download-outline" size={15} color={colors.accentDark} /><Text style={styles.dlText}>Save</Text></TouchableOpacity>
                </View>
              ))}
            </Card>
          ) : null}

          <Card style={{ marginTop: 14 }}>
            <SectionTitle>Comments & Instructions</SectionTitle>
            {comments.length === 0 ? <Text style={styles.muted}>No comments yet.</Text> : comments.map((c) => (
              <View key={c.id || c._id} style={[styles.comment, c.authorRole === 'head' && styles.commentHead]}>
                <Text style={styles.cHead}><Text style={styles.cName}>{c.authorName}</Text>  <Text style={styles.cTime}>{fmtDT(c.createdAt)}</Text></Text>
                <Text style={styles.cText}>{c.text}</Text>
              </View>
            ))}
            <View style={styles.replyRow}>
              <TextInput style={styles.reply} value={text} onChangeText={setText} placeholder={isHead ? 'Add instruction…' : 'Write a reply…'} placeholderTextColor={colors.muted} multiline />
              <TouchableOpacity style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]} disabled={!text.trim() || sending} onPress={send}><Ionicons name="send" size={16} color={colors.white} /></TouchableOpacity>
            </View>
          </Card>

          <View style={{ marginTop: 18 }}>
            <TasksSection projectId={id} tasks={tasks} isHead={isHead} userId={userId} members={members} onChanged={reload} />
          </View>

          <View style={{ marginTop: 18 }}>
            <HistorySection reports={reports} onOpen={(r) => navigation.navigate('ReportDetail', { id: r.id || r._id, title: p.name || name, report: r })} />
          </View>
        </View>
      ) : null}
    </RefreshScroll>
  );
}

/* ---------------- Design requests for this project ---------------- */
function DesignSection({ projectId, projectName, navigation }) {
  const { data, loading, error, reload } = useApi(() => DesignRequestsAPI.list(), [projectId]);
  const all = Array.isArray(data) ? data : (data?.requests || data?.designRequests || []);
  const list = all.filter((d) => d.execProjectId === projectId || d.projectName === projectName);
  return (
    <View>
      <View style={styles.secHead}>
        <SectionTitle>Design requests ({list.length})</SectionTitle>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('NewDesignRequest')}>
          <Ionicons name="add" size={16} color={colors.white} /><Text style={styles.addBtnText}>Raise</Text>
        </TouchableOpacity>
      </View>
      {loading && !data ? <Card><Loader label="Loading…" /></Card>
        : error && !data ? <Card><ErrorView error={error} onRetry={reload} /></Card>
        : list.length === 0 ? <Card><Text style={styles.empty}>No design requests for this project.</Text></Card>
        : list.map((d) => (
          <Card key={d.id || d._id} style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.taskTitle} numberOfLines={2}>{d.requirement || d.title || 'Design request'}</Text>
              <Badge value={d.status} />
            </View>
            {d.description ? <Text style={styles.sub} numberOfLines={2}>{d.description}</Text> : null}
            <Text style={styles.sub}>{d.requestedByUser ? `Raised by ${d.requestedByUser}` : ''}{d.dueDate ? ` · due ${fmt(d.dueDate)}` : ''}</Text>
          </Card>
        ))}
    </View>
  );
}

/* ---------------- Daily Tasks ---------------- */
function TasksSection({ projectId, tasks, isHead, userId, members, onChanged }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [reFor, setReFor] = useState(null);

  const add = async () => {
    if (!title.trim()) { setErr('Enter a task title.'); return; }
    if (!assignee) { setErr('Choose a team member.'); return; }
    setBusy(true); setErr('');
    try {
      await ProjectsAPI.addTask(projectId, { title: title.trim(), assigneeId: assignee, dueDate: dueDate.trim(), details: details.trim() });
      setTitle(''); setAssignee(''); setDueDate(''); setDetails(''); setOpen(false); onChanged();
    } catch (e) { setErr(e.message || 'Could not add the task.'); } finally { setBusy(false); }
  };
  const setStatus = async (t, status) => { try { await ProjectsAPI.setTaskStatus(projectId, t.id || t._id, status); onChanged(); } catch (e) { Alert.alert('Could not update', e.message || ''); } };
  const reassign = async (t, toId) => { setReFor(null); if (!toId || toId === t.assigneeId) return; try { await ProjectsAPI.reassignTask(projectId, t.id || t._id, toId); onChanged(); } catch (e) { Alert.alert('Could not reassign', e.message || ''); } };
  const del = (t) => Alert.alert('Delete task', `Delete "${t.title}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await ProjectsAPI.deleteTask(projectId, t.id || t._id); onChanged(); } catch (e) { Alert.alert('Could not delete', e.message || ''); } } }]);

  const visible = isHead ? tasks : tasks.filter((t) => t.assigneeId === userId);
  const done = tasks.filter((t) => t.status === 'Done').length;

  return (
    <View>
      <View style={styles.secHead}>
        <SectionTitle>Daily Tasks ({visible.length}{tasks.length ? ` · ${done}/${tasks.length} done` : ''})</SectionTitle>
        {isHead ? (
          <TouchableOpacity style={styles.addBtn} onPress={() => setOpen((v) => !v)}>
            <Ionicons name={open ? 'close' : 'add'} size={16} color={colors.white} /><Text style={styles.addBtnText}>{open ? 'Close' : 'Add task'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {isHead && open ? (
        <Card style={{ marginBottom: 10 }}>
          <Field label="Task title" required><Input value={title} onChangeText={setTitle} placeholder="e.g. Complete column footing" /></Field>
          <Field label="Assign to" required>
            <View style={styles.wrapRow}>
              {members.length === 0 ? <Text style={styles.muted}>No team members found.</Text> : members.map((m) => (
                <TouchableOpacity key={m.id} onPress={() => setAssignee(m.id)} style={[styles.opt, assignee === m.id && styles.optOn]}>
                  <Text style={[styles.optText, assignee === m.id && { color: colors.white }]} numberOfLines={1}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
          <Field label="Due date"><Input value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" /></Field>
          <Field label="Description (optional)"><Input value={details} onChangeText={setDetails} placeholder="Any detail or instructions for this task" multiline /></Field>
          {err ? <Text style={styles.err}>{err}</Text> : null}
          <Button title="Add task" icon="add" onPress={add} loading={busy} style={{ marginTop: 6 }} />
        </Card>
      ) : null}

      {visible.length === 0 ? (
        <Card><Text style={styles.empty}>{isHead ? 'No tasks yet.' : 'No tasks assigned to you.'}</Text></Card>
      ) : visible.map((t) => {
        const mine = t.assigneeId === userId;
        const canStatus = isHead || mine;
        const overdue = t.dueDate && t.status !== 'Done' && t.dueDate < new Date().toISOString().slice(0, 10);
        return (
          <Card key={t.id || t._id} style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.taskTitle} numberOfLines={2}>{t.title}</Text>
              {isHead ? <TouchableOpacity onPress={() => del(t)}><Ionicons name="trash-outline" size={17} color={colors.muted} /></TouchableOpacity> : null}
            </View>
            {t.details ? <Text style={styles.taskDet}>{t.details}</Text> : null}
            <Text style={styles.sub}><Ionicons name="person-outline" size={12} color={colors.muted} /> {t.assigneeName || 'Unassigned'}{t.dueDate ? ` · due ${fmt(t.dueDate)}` : ''}{overdue ? '  ⚠ Overdue' : ''}</Text>
            {canStatus ? (
              <View style={{ marginTop: 8 }}><Chips options={TASK_STATUSES} value={t.status} onToggle={(s) => setStatus(t, s)} /></View>
            ) : <View style={{ marginTop: 6 }}><Badge value={t.status} /></View>}
            {isHead ? (
              reFor === (t.id || t._id) ? (
                <View style={[styles.wrapRow, { marginTop: 8 }]}>
                  {members.map((m) => (
                    <TouchableOpacity key={m.id} onPress={() => reassign(t, m.id)} style={[styles.opt, t.assigneeId === m.id && styles.optOn]}>
                      <Text style={[styles.optText, t.assigneeId === m.id && { color: colors.white }]} numberOfLines={1}>{m.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <TouchableOpacity style={[styles.miniBtn, { marginTop: 8 }]} onPress={() => setReFor(t.id || t._id)}>
                  <Ionicons name="repeat-outline" size={15} color={colors.accentDark} /><Text style={styles.miniBtnText}>Reassign</Text>
                </TouchableOpacity>
              )
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

/* ---------------- Materials ---------------- */
function MaterialsSection({ projectId, canRaise }) {
  const { data, loading, error, reload } = useApi(() => MaterialsAPI.list({ projectId }), [projectId]);
  const list = Array.isArray(data) ? data : (data?.requests || []);
  const [open, setOpen] = useState(false);
  const [material, setMaterial] = useState('');
  const [spec, setSpec] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState('');
  const [boq, setBoq] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pickBoq = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ multiple: true, type: ['application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] });
      if (r.canceled) return;
      setBoq((prev) => [...prev, ...(r.assets || [])]);
    } catch { setErr('Could not open the file picker.'); }
  };
  const raise = async () => {
    if (!material.trim()) { setErr('Enter the material / item name.'); return; }
    setBusy(true); setErr('');
    try {
      const res = await MaterialsAPI.create({ projectId, material: material.trim(), spec: spec.trim(), qty, unit: unit.trim(), neededBy: neededBy.trim(), notes: notes.trim(), category });
      const id = res?.request?.id;
      if (id && boq.length) { try { await MaterialsAPI.uploadBoq(id, boq); } catch { /* keep request even if BOQ fails */ } }
      setMaterial(''); setSpec(''); setQty(''); setUnit(''); setNeededBy(''); setNotes(''); setCategory(''); setBoq([]); setOpen(false); reload();
    } catch (e) { setErr(e.message || 'Could not raise the request.'); } finally { setBusy(false); }
  };

  return (
    <View>
      <View style={styles.secHead}>
        <SectionTitle>Materials ({list.length})</SectionTitle>
        {canRaise ? (
          <TouchableOpacity style={styles.addBtn} onPress={() => setOpen((v) => !v)}>
            <Ionicons name={open ? 'close' : 'add'} size={16} color={colors.white} /><Text style={styles.addBtnText}>{open ? 'Close' : 'Request'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {canRaise && open ? (
        <Card style={{ marginBottom: 10 }}>
          <Field label="Category"><Chips options={MATERIAL_CATEGORIES} value={category} onToggle={setCategory} /></Field>
          <Field label="Material / item" required><Input value={material} onChangeText={setMaterial} placeholder="e.g. PU insulated roof sheet" /></Field>
          <Field label="Specification"><Input value={spec} onChangeText={setSpec} placeholder="e.g. 40mm, Blue" /></Field>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Field label="Qty"><Input value={qty} onChangeText={setQty} placeholder="0" keyboardType="numeric" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Unit"><Input value={unit} onChangeText={setUnit} placeholder="nos / sqft" /></Field></View>
            <View style={{ flex: 1 }}><Field label="Needed by"><Input value={neededBy} onChangeText={setNeededBy} placeholder="YYYY-MM-DD" /></Field></View>
          </View>
          <Field label="Notes (optional)"><Input value={notes} onChangeText={setNotes} placeholder="Any detail for the purchase team" /></Field>
          <Field label="BOQ (Excel / PDF)">
            <TouchableOpacity style={styles.attachBtn} onPress={pickBoq}>
              <Ionicons name="attach" size={17} color={colors.accentDark} /><Text style={styles.attachText}>{boq.length ? `${boq.length} file(s) attached` : 'Attach BOQ'}</Text>
            </TouchableOpacity>
          </Field>
          {err ? <Text style={styles.err}>{err}</Text> : null}
          <Button title="Send to Procurement" icon="cube" onPress={raise} loading={busy} style={{ marginTop: 6 }} />
        </Card>
      ) : null}

      {loading && !data ? <Card><Loader label="Loading materials…" /></Card>
        : error && !data ? <Card><ErrorView error={error} onRetry={reload} /></Card>
        : list.length === 0 ? <Card><Text style={styles.empty}>No material requirements yet.</Text></Card>
        : list.map((m) => (
          <Card key={m.id || m._id} style={{ marginBottom: 8, borderLeftWidth: 4, borderLeftColor: statusColor(m.status).fg }}>
            <View style={styles.rowBetween}>
              <Text style={styles.taskTitle} numberOfLines={2}>{m.material}</Text>
              <Badge value={m.status} />
            </View>
            <Text style={styles.sub}>{m.ref ? `${m.ref} · ` : ''}{[m.qty ? `${m.qty} ${m.unit || ''}`.trim() : '', m.category].filter(Boolean).join(' · ')}</Text>
            {m.spec ? <Text style={styles.sub}>{m.spec}</Text> : null}
            {m.neededBy ? <Text style={styles.sub}>Needed by {fmt(m.neededBy)}</Text> : null}
            {(m.boq || []).length ? <Text style={styles.sub}><Ionicons name="document-attach-outline" size={12} color={colors.muted} /> {(m.boq || []).length} BOQ file(s)</Text> : null}
          </Card>
        ))}
    </View>
  );
}

/* ---------------- Project History (date-wise) ---------------- */
function HistorySection({ reports, onOpen }) {
  const groups = {};
  reports.forEach((r) => { const d = r.reportDate || String(r.createdAt || '').slice(0, 10); (groups[d] = groups[d] || []).push(r); });
  const dates = Object.keys(groups).sort().reverse();
  return (
    <View>
      <SectionTitle>Project History{dates.length ? ` · ${reports.length} update(s) over ${dates.length} day(s)` : ''}</SectionTitle>
      {dates.length === 0 ? (
        <Card><Text style={styles.empty}>History builds up as the team submits daily updates.</Text></Card>
      ) : dates.map((d) => (
        <View key={d} style={{ marginBottom: 6 }}>
          <Text style={styles.histDate}>{fmt(d)}</Text>
          {groups[d].map((r) => (
            <TouchableOpacity key={r.id || r._id} activeOpacity={0.8} onPress={() => onOpen(r)} style={styles.histRow}>
              <View style={styles.histDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.histTop}>{r.engineerName || ''}{r.projectStatus ? ` · ${r.projectStatus}` : ''}</Text>
                {r.todayProgress || r.workCompleted ? <Text style={styles.histText} numberOfLines={2}>{r.todayProgress || r.workCompleted}</Text> : null}
                {(r.photos || []).length ? <Text style={styles.metaTag}>📷 {(r.photos || []).length} photo(s)</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 8 },
  typeTag: { backgroundColor: colors.accentLight, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  typeTagText: { fontSize: 11, fontWeight: '800', color: colors.accentDark },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  danger: { color: colors.red, fontSize: 12.5, fontWeight: '700', marginTop: 6 },
  triRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, backgroundColor: colors.sunk, borderRadius: radius.md, paddingVertical: 11 },
  tri: { flex: 1, alignItems: 'center' },
  triDiv: { width: 1, height: 28, backgroundColor: colors.line },
  triLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  triVal: { fontSize: 13, color: colors.text, fontWeight: '800', marginTop: 3 },
  miniBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.accentLight, paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.sm, alignSelf: 'flex-start', marginTop: 12 },
  miniBtnText: { color: colors.accentDark, fontWeight: '700', fontSize: 12.5 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  opt: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, maxWidth: 220 },
  optOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  optText: { fontSize: 12.5, fontWeight: '600', color: colors.text },
  tabBar: { flexDirection: 'row', backgroundColor: colors.sunk, borderRadius: radius.md, padding: 4, marginTop: 14 },
  tabItem: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  tabItemOn: { backgroundColor: colors.card, ...{ shadowColor: '#1e1b4b', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 } },
  tabText: { fontSize: 12.5, fontWeight: '700', color: colors.muted },
  tabTextOn: { color: colors.accentDark },
  updDate: { fontSize: 13.5, fontWeight: '800', color: colors.text },
  updProg: { fontSize: 12.5, fontWeight: '800', color: colors.accent },
  updText: { fontSize: 13.5, color: colors.text, marginTop: 7, lineHeight: 19 },
  block: { color: colors.text, fontSize: 13.5, marginTop: 5, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 13, marginTop: 5 },
  hr: { height: 1, backgroundColor: colors.lineSoft, marginVertical: 14 },
  attRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 },
  attIc: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  attName: { flex: 1, fontSize: 12.5, color: colors.text, fontWeight: '600' },
  dl: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 9, paddingVertical: 7, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line },
  dlText: { color: colors.accentDark, fontWeight: '700', fontSize: 12 },
  comment: { backgroundColor: colors.sunk, borderRadius: radius.sm, padding: 11, marginTop: 9 },
  commentHead: { backgroundColor: colors.accentLight },
  cHead: { marginBottom: 3 },
  cName: { fontSize: 13, fontWeight: '800', color: colors.text },
  cTime: { fontSize: 11, color: colors.muted },
  cText: { fontSize: 13.5, color: colors.text, lineHeight: 19 },
  replyRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  reply: { flex: 1, minHeight: 42, maxHeight: 110, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text, backgroundColor: colors.card },
  sendBtn: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  addBtnText: { color: colors.white, fontWeight: '800', fontSize: 12.5 },
  row2: { flexDirection: 'row', gap: 10 },
  attachBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 14, backgroundColor: colors.card },
  attachText: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
  taskTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  taskDet: { fontSize: 13, color: colors.text, marginTop: 4, lineHeight: 18 },
  metaTag: { fontSize: 12, color: colors.muted, marginTop: 3 },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 10 },
  err: { color: colors.red, fontSize: 13, marginTop: 10, fontWeight: '600' },
  histDate: { fontSize: 13, fontWeight: '800', color: colors.navy, marginTop: 6, marginBottom: 6 },
  histRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.lineSoft },
  histDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent, marginTop: 4 },
  histTop: { fontSize: 13, fontWeight: '700', color: colors.text },
  histText: { fontSize: 13, color: colors.text, marginTop: 3, lineHeight: 18 },
});
