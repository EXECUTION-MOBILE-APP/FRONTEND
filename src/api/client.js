// API client for the Execution Portal backend (same server & JWT as the web portal).
// Base URL comes from app.json -> expo.extra.apiUrl. The token is kept in AsyncStorage
// and sent as a Bearer header. Nothing is hard-coded per-user; everything is fetched live.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const BASE = String(
  (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.apiUrl) ||
    'https://backend-d1by.onrender.com'
).replace(/\/$/, '');

const TOKEN_KEY = 'ep_token';

let memToken = null;               // cached so hot paths don't hit storage every call
let onUnauthorized = null;         // set by AuthContext to force a logout on 401

export const api_base = BASE;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export async function getToken() {
  if (memToken) return memToken;
  try { memToken = await AsyncStorage.getItem(TOKEN_KEY); } catch { memToken = null; }
  return memToken;
}
export async function setToken(t) {
  memToken = t || null;
  try {
    if (t) await AsyncStorage.setItem(TOKEN_KEY, t);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore storage errors */ }
}

// Core request helper. `path` starts with '/', e.g. '/projects'.
export async function api(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {};
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (auth) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: payload, signal });
  } catch (e) {
    throw new ApiError('Network error — check your connection and try again.', 0);
  }
  if (res.status === 401 && auth) {
    await setToken(null);
    if (onUnauthorized) onUnauthorized();
    throw new ApiError('Session ended — please log in again.', 401);
  }
  let data = null;
  const text = await res.text();
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  if (!res.ok) {
    const msg = (data && data.error) || (data && data.message) || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }
  return data;
}

// Multipart upload (photos / BOQ / attachments). `parts` is an array of
// { name, uri, type, fileName } for files, plus `fields` for plain text fields.
export async function upload(path, { fields = {}, files = [], method = 'POST' } = {}) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  });
  files.forEach((f) => {
    form.append(f.name, { uri: f.uri, name: f.fileName || 'upload', type: f.type || 'application/octet-stream' });
  });
  const headers = {};
  const t = await getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: form });
  } catch (e) {
    throw new ApiError('Upload failed — check your connection and try again.', 0);
  }
  if (res.status === 401) { await setToken(null); if (onUnauthorized) onUnauthorized(); throw new ApiError('Session ended — please log in again.', 401); }
  let data = null; const text = await res.text();
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  if (!res.ok) throw new ApiError((data && (data.error || data.message)) || `Upload failed (${res.status})`, res.status, data);
  return data;
}

// Authenticated file URLs (photos, BOQ) — the backend accepts ?token= for these GETs.
export function photoUrl(reportId, photoId, { download = false } = {}) {
  const base = `${BASE}/api/reports/${reportId}/photos/${photoId}`;
  return memToken ? `${base}?token=${encodeURIComponent(memToken)}${download ? '&download=1' : ''}` : base;
}
export function boqUrl(materialId, fileId, { download = false } = {}) {
  const base = `${BASE}/api/materials/${materialId}/boq/${fileId}`;
  return memToken ? `${base}?token=${encodeURIComponent(memToken)}${download ? '&download=1' : ''}` : base;
}

// Download a protected file (project attachment, BOQ, photo) WITH the bearer header, then open
// it via the system viewer / share sheet. Opening the raw URL in the browser fails because the
// browser sends no auth header — this is the reliable way to view/save attachments on a device.
// `path` is relative to /api, e.g. `/projects/<id>/attachments/<fileId>`.
export async function downloadAndOpen(path, name) {
  const t = await getToken();
  const safe = String(name || 'file').replace(/[^\w.\-]+/g, '_');
  const target = `${FileSystem.cacheDirectory}${Date.now()}_${safe}`;
  const res = await FileSystem.downloadAsync(`${BASE}/api${path}`, target, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!res || res.status >= 400) throw new ApiError(`Could not download the file (${res ? res.status : 'no response'}).`, res ? res.status : 0);
  if (await Sharing.isAvailableAsync()) { await Sharing.shareAsync(res.uri); return res.uri; }
  throw new ApiError('Sharing is not available on this device.', 0);
}

export class ApiError extends Error {
  constructor(message, status, data) { super(message); this.name = 'ApiError'; this.status = status; this.data = data; }
}
