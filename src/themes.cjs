'use strict';

const elegantFont = '"Cormorant Garamond", "Palatino Linotype", Palatino, Georgia, serif';
const paperFont = 'Literata, "Charter", "Bitstream Charter", Georgia, serif';
const midnightFont = 'Manrope, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const cleanFont = '-apple-system, BlinkMacSystemFont, "Segoe WPC", "Segoe UI", system-ui, Ubuntu, "Droid Sans", sans-serif';
const codeFont = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';
const cleanCodeFont = '"SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
const colors = (background, text, heading, muted, accent, link, border, surface, surfaceAlt, codeBackground, quoteBackground, completedTask) => ({
  background, text, heading, muted, accent, link, border, surface, surfaceAlt, codeBackground, quoteBackground, completedTask,
  highlightBackground: '#f2da94', highlightText: '#382d1f'
});
const presets = {
  clean: {
    name: 'Clean', description: 'Simple system type, close to VS Code\'s own preview.',
    typography: { bodyFont: cleanFont, headingFont: cleanFont, codeFont: cleanCodeFont, fontSize: 14, lineHeight: 1.6, headingScale: 1, letterSpacing: 0, headingWeight: 600, headingStyle: 'normal', headingLetterSpacing: 0, emphasisWeight: 600, codeScale: 0.92 },
    layout: { readingWidth: 880, pagePadding: 28, paragraphSpacing: 1, borderRadius: 4 },
    colors: { ...colors('#ffffff', '#333333', '#1f1f1f', '#616161', '#005fb8', '#005fb8', '#e5e5e5', '#f3f3f3', '#f8f8f8', '#f3f3f3', '#f6f6f6', '#616161'), highlightBackground: '#fff1a8', highlightText: '#333333' },
    darkColors: { ...colors('#1f1f1f', '#cccccc', '#e7e7e7', '#9d9d9d', '#4daafc', '#4daafc', '#3c3c3c', '#2b2b2b', '#252525', '#181818', '#262626', '#a0a0a0'), highlightBackground: '#5c4a12', highlightText: '#f5ecc9' }
  },
  elegant: {
    name: 'Elegant', description: 'Flowing italic headings, fine serif text, and warm ivory.',
    typography: { bodyFont: elegantFont, headingFont: elegantFont, codeFont, fontSize: 19, lineHeight: 1.6, headingScale: 1, letterSpacing: 0, headingWeight: 400, headingStyle: 'italic', headingLetterSpacing: 0, emphasisWeight: 600, codeScale: 0.76 },
    layout: { readingWidth: 700, pagePadding: 48, paragraphSpacing: 1, borderRadius: 4 },
    colors: colors('#fcfaf6', '#3d3730', '#3d342d', '#71685e', '#927452', '#765637', '#e4dacf', '#f1ebe2', '#f7f2eb', '#eee7dc', '#f2ebe1', '#6f6559'),
    darkColors: colors('#211d19', '#e8dfd3', '#f6eee2', '#bdb0a0', '#cfb08b', '#dec19a', '#443a31', '#2b251f', '#261f1a', '#302820', '#30271f', '#c0b3a4')
  },
  paper: {
    name: 'Paper', description: 'Book typography, natural paper, and quiet ink.',
    typography: { bodyFont: paperFont, headingFont: paperFont, codeFont, fontSize: 17, lineHeight: 1.7, headingScale: 0.9, letterSpacing: 0, headingWeight: 500, headingStyle: 'normal', headingLetterSpacing: -0.015, emphasisWeight: 600, codeScale: 0.84 },
    layout: { readingWidth: 720, pagePadding: 48, paragraphSpacing: 1.1, borderRadius: 3 },
    colors: colors('#fcfbf7', '#34332f', '#242522', '#66675f', '#666b5a', '#455b4e', '#e4e0d7', '#f1efe7', '#f7f5ee', '#eeece3', '#f0ede4', '#5e6259'),
    darkColors: colors('#232320', '#e4e3da', '#f5f2e7', '#b9b8ae', '#c6cab5', '#cfd4bc', '#41433a', '#2e3028', '#292b24', '#303229', '#2e3027', '#b9bbae')
  },
  midnight: {
    name: 'Midnight', description: 'Deep navy, moonlight blue, and soft modern type.',
    typography: { bodyFont: midnightFont, headingFont: midnightFont, codeFont, fontSize: 16, lineHeight: 1.7, headingScale: 0.9, letterSpacing: 0.005, headingWeight: 500, headingStyle: 'normal', headingLetterSpacing: -0.02, emphasisWeight: 600, codeScale: 0.875 },
    layout: { readingWidth: 740, pagePadding: 48, paragraphSpacing: 1.1, borderRadius: 6 },
    colors: { ...colors('#f4f6fb', '#303b4e', '#25344a', '#5c6a7b', '#526d92', '#365581', '#dae2ee', '#e9eef7', '#eff3f9', '#e4ebf5', '#e6edf7', '#566578'), highlightBackground: '#dce7f9', highlightText: '#26384d' },
    darkColors: { ...colors('#101724', '#d1dbe8', '#ebf1f8', '#a7b6c9', '#9dbcea', '#a6c7f0', '#2c3b51', '#151f30', '#121c2c', '#182438', '#19253a', '#a7b6c9'), highlightBackground: '#334866', highlightText: '#eef4fc' }
  }
};

const numeric = {
  typography: { fontSize: [12, 32], lineHeight: [1.2, 2.4], headingScale: [0.7, 1.6], letterSpacing: [-0.05, 0.15], headingWeight: [300, 700], headingLetterSpacing: [-0.05, 0.1], emphasisWeight: [500, 700], codeScale: [0.6, 1.2] },
  layout: { readingWidth: [320, 1400], pagePadding: [12, 100], paragraphSpacing: [0.5, 2.5], borderRadius: [0, 28] }
};
const colorTokens = { background: 'page', text: 'text', heading: 'heading', muted: 'muted', accent: 'accent', link: 'link', border: 'line', surface: 'surface', surfaceAlt: 'surface-alt', codeBackground: 'code-surface', quoteBackground: 'accent-soft', completedTask: 'task-complete', highlightBackground: 'highlight-background', highlightText: 'highlight-text' };
const fontTokens = { bodyFont: 'body', headingFont: 'heading', codeFont: 'mono' };
const validObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function sanitizeCustom(value) {
  if (!validObject(value)) return {};
  const result = {};
  if (Object.hasOwn(presets, value.baseTheme)) result.baseTheme = value.baseTheme;
  for (const section of ['typography', 'layout', 'colors', 'darkColors']) {
    if (!validObject(value[section])) continue;
    const values = {};
    for (const [key, input] of Object.entries(value[section])) {
      const limits = numeric[section]?.[key];
      if (limits && typeof input === 'number' && Number.isFinite(input)) values[key] = Math.max(limits[0], Math.min(limits[1], input));
      else if (section === 'typography' && key === 'headingStyle' && ['normal', 'italic'].includes(input)) values[key] = input;
      else if (section === 'typography' && Object.hasOwn(fontTokens, key) && typeof input === 'string' && input.length > 0 && input.length <= 500 && !/[;{}<>\\\r\n]|url\s*\(|@import/i.test(input)) values[key] = input;
      else if ((section === 'colors' || section === 'darkColors') && Object.hasOwn(colorTokens, key) && typeof input === 'string' && /^#[\da-f]{6}$/i.test(input)) values[key] = input;
    }
    result[section] = values;
  }
  if (typeof value.css === 'string') result.css = value.css.slice(0, 20000);
  return result;
}

function resolveSettings(input = {}) {
  const theme = [...Object.keys(presets), 'custom'].includes(input.theme) ? input.theme : 'clean';
  const custom = sanitizeCustom(input.custom);
  const base = theme === 'custom' ? custom.baseTheme || 'clean' : theme;
  const preset = presets[base];
  return {
    theme, base, appearance: ['auto', 'light', 'dark'].includes(input.appearance) ? input.appearance : 'auto',
    custom,
    typography: { ...preset.typography, ...(theme === 'custom' ? custom.typography : {}) },
    layout: { ...preset.layout, ...(theme === 'custom' ? custom.layout : {}) },
    colors: { ...preset.colors, ...(theme === 'custom' ? custom.colors : {}) },
    darkColors: { ...preset.darkColors, ...(theme === 'custom' ? custom.darkColors : {}) },
    css: theme === 'custom' && input.trusted !== false ? custom.css || '' : ''
  };
}

function variables(settings, dark, highContrast = false) {
  const vars = {};
  const { typography: t, layout: l } = settings;
  for (const [key, token] of Object.entries(fontTokens)) vars[`--md-font-${token}`] = t[key];
  Object.assign(vars, {
    '--md-font-size': `${t.fontSize}px`, '--md-line-height': String(t.lineHeight), '--md-heading-scale': String(t.headingScale), '--md-letter-spacing': `${t.letterSpacing}em`,
    '--md-heading-weight': String(t.headingWeight), '--md-heading-style': t.headingStyle, '--md-heading-letter-spacing': `${t.headingLetterSpacing}em`, '--md-emphasis-weight': String(t.emphasisWeight), '--md-code-scale': String(t.codeScale),
    '--md-reading-width': `${l.readingWidth}px`, '--md-page-padding': `${l.pagePadding}px`, '--md-paragraph-spacing': `${l.paragraphSpacing}em`, '--md-radius': `${l.borderRadius}px`
  });
  const isDark = settings.appearance === 'auto' ? dark : settings.appearance === 'dark';
  if (!highContrast) {
    for (const [key, token] of Object.entries(colorTokens)) vars[`--md-${token}`] = (isDark ? settings.darkColors : settings.colors)[key];
    vars['color-scheme'] = isDark ? 'dark' : 'light';
  }
  return vars;
}

module.exports = { presets, numeric, colorTokens, resolveSettings, sanitizeCustom, variables };
