'use strict';

const bodyFont = '"Avenir Next", Avenir, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const headingFont = '"Iowan Old Style", Baskerville, "Palatino Linotype", Georgia, serif';
const codeFont = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';
const colors = (background, text, heading, muted, accent, link, border, surface, surfaceAlt, codeBackground, quoteBackground, completedTask) => ({
  background, text, heading, muted, accent, link, border, surface, surfaceAlt, codeBackground, quoteBackground, completedTask,
  highlightBackground: '#f2da94', highlightText: '#382d1f'
});
const presets = {
  elegant: {
    name: 'Elegant', description: 'Warm paper. Thoughtful typography.',
    typography: { bodyFont, headingFont, codeFont, fontSize: 17, lineHeight: 1.8, headingScale: 1, letterSpacing: -0.008 },
    layout: { readingWidth: 760, pagePadding: 48, paragraphSpacing: 1.3, borderRadius: 12 },
    colors: colors('#faf9f6', '#303934', '#1d332a', '#647067', '#37775e', '#246a53', '#dedfd7', '#f0f1eb', '#f5f5f0', '#e9ede7', '#edf4ee', '#606d64'),
    darkColors: colors('#191f1c', '#dbe3dc', '#f0f4ee', '#a9baae', '#8bc8a9', '#a1ddbf', '#37433b', '#232d27', '#202923', '#252f29', '#24352c', '#a9baae')
  },
  paper: {
    name: 'Paper', description: 'A clean page. Room to think.',
    typography: { bodyFont: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', headingFont: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', codeFont, fontSize: 16, lineHeight: 1.75, headingScale: 0.9, letterSpacing: 0 },
    layout: { readingWidth: 800, pagePadding: 44, paragraphSpacing: 1.2, borderRadius: 6 },
    colors: colors('#ffffff', '#263341', '#15283e', '#586879', '#326aa9', '#245f9f', '#dce3eb', '#f1f5fa', '#f8fafc', '#eef3f8', '#eef5fc', '#526477'),
    darkColors: colors('#1a2029', '#dae3ed', '#f1f5fa', '#a9b9cc', '#89b8f0', '#9bc7fa', '#394659', '#232e3c', '#202a36', '#263344', '#23354a', '#a9b9cc')
  },
  midnight: {
    name: 'Midnight', description: 'Quiet contrast. A little after hours.',
    typography: { bodyFont, headingFont: 'Georgia, "Times New Roman", serif', codeFont, fontSize: 17, lineHeight: 1.85, headingScale: 0.95, letterSpacing: 0 },
    layout: { readingWidth: 740, pagePadding: 48, paragraphSpacing: 1.4, borderRadius: 10 },
    colors: colors('#f6f5fa', '#383544', '#292438', '#6c6479', '#7253a0', '#684691', '#ddd7e7', '#ece8f4', '#f1eef7', '#eae5f2', '#ede7f6', '#655b74'),
    darkColors: colors('#18161f', '#e0dce9', '#f2edf9', '#b4a9c8', '#bfa0eb', '#ceb4f1', '#3e354f', '#262131', '#211d2b', '#2c2538', '#2b2338', '#b4a9c8')
  }
};

const numeric = {
  typography: { fontSize: [12, 32], lineHeight: [1.2, 2.4], headingScale: [0.7, 1.6], letterSpacing: [-0.05, 0.15] },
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
      else if (section === 'typography' && Object.hasOwn(fontTokens, key) && typeof input === 'string' && input.length > 0 && input.length <= 500 && !/[;{}<>\\\r\n]|url\s*\(|@import/i.test(input)) values[key] = input;
      else if ((section === 'colors' || section === 'darkColors') && Object.hasOwn(colorTokens, key) && typeof input === 'string' && /^#[\da-f]{6}$/i.test(input)) values[key] = input;
    }
    result[section] = values;
  }
  if (typeof value.css === 'string') result.css = value.css.slice(0, 20000);
  return result;
}

function resolveSettings(input = {}) {
  const theme = [...Object.keys(presets), 'custom'].includes(input.theme) ? input.theme : 'elegant';
  const custom = sanitizeCustom(input.custom);
  const preset = presets[theme === 'custom' ? custom.baseTheme || 'elegant' : theme];
  return {
    theme, appearance: ['auto', 'light', 'dark'].includes(input.appearance) ? input.appearance : 'auto',
    tasksEnabled: input.tasksEnabled !== false, autoSave: input.autoSave === true, custom,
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
