// Theme — matches the Tesco Execution Portal mobile Figma design (indigo #4338CA primary on a
// light lavender-slate background #F4F5FA, deep navy #1E1B4B headers, Tailwind-style pastel
// status tints). Single source of truth for colour, spacing, radius, elevation and type — every
// screen reads from here so the Figma look stays consistent across the whole app.
export const colors = {
  navy: '#1e1b4b',
  navy2: '#312e81',
  accent: '#4338ca',       // Figma primary indigo (buttons, progress, active tab, links, FAB)
  accentDark: '#3730a3',   // deeper indigo for text / pressed states on light surfaces
  accentInk: '#312e81',
  accentLight: '#eef2ff',  // indigo-50 — badge / soft button / chip tint
  bg: '#f4f5fa',           // Figma app background
  sunk: '#eef1f6',
  card: '#ffffff',
  line: '#e5e7ef',
  lineSoft: '#f1f3f7',
  text: '#0f172a',
  text2: '#334155',
  muted: '#64748b',
  faint: '#94a3b8',
  // status / semantic — Tailwind 50 bg + 700 fg to match the Figma pastel stat cards & badges
  green: '#047857',
  greenSoft: '#ecfdf5',
  amber: '#b45309',
  amberSoft: '#fff7ed',
  red: '#b91c1c',
  redSoft: '#fef2f2',
  blue: '#4338ca',         // "in progress / ordered / new" render indigo like the Figma
  blueSoft: '#eef2ff',
  white: '#ffffff',
};

// Maps a project/task/material status or priority to a colour pair for badges.
export const statusColor = (s = '') => {
  const v = String(s).toLowerCase();
  if (/(completed|delivered|approved|done|accepted|paid)/.test(v)) return { fg: colors.green, bg: colors.greenSoft };
  if (/(progress|ordered|ongoing|partial|in review|pending review|new)/.test(v)) return { fg: colors.blue, bg: colors.blueSoft };
  if (/(hold|pending|required|not started|requested|medium)/.test(v)) return { fg: colors.amber, bg: colors.amberSoft };
  if (/(delayed|overdue|rejected|urgent|high|unpaid|cancelled)/.test(v)) return { fg: colors.red, bg: colors.redSoft };
  return { fg: colors.muted, bg: colors.sunk };
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22 };
export const radius = { sm: 10, md: 12, lg: 16, pill: 999 };

// Type scale — consistent sizes/weights used across screens.
export const type = {
  h1: { fontSize: 22, fontWeight: '800' },
  h2: { fontSize: 18, fontWeight: '800' },
  title: { fontSize: 15.5, fontWeight: '700' },
  body: { fontSize: 14, fontWeight: '400' },
  label: { fontSize: 12, fontWeight: '700' },
  caption: { fontSize: 12, fontWeight: '500' },
};

// Elevation tiers — soft, modern shadows (iOS) + matching Android elevation.
export const shadowSm = { shadowColor: '#1e1b4b', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 };
export const shadowMd = { shadowColor: '#1e1b4b', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 };
export const shadowLg = { shadowColor: '#1e1b4b', shadowOpacity: 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 7 };
export const shadow = shadowSm; // back-compat alias
