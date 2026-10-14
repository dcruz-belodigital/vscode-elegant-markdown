const { variables } = require('./themes.cjs');
let applied = [];
let lastCss = '';
function apply() {
  const marker = document.querySelector('.em-native-settings');
  if (!marker) return;
  let settings;
  try { settings = JSON.parse(marker.dataset.settings); } catch { return; }
  for (const key of applied) document.body.style.removeProperty(key);
  const contrast = document.body.classList.contains('vscode-high-contrast') || document.body.classList.contains('vscode-high-contrast-light') || matchMedia('(forced-colors: active)').matches;
  const vars = variables(settings, document.body.classList.contains('vscode-dark'), contrast);
  for (const [key, value] of Object.entries(vars)) document.body.style.setProperty(key, value);
  applied = Object.keys(vars);
  document.body.dataset.emTheme = settings.base;
  let style = document.getElementById('em-native-custom-css');
  if (!style) { style = document.createElement('style'); style.id = 'em-native-custom-css'; document.head.append(style); }
  const css = contrast || matchMedia('(forced-colors: active)').matches ? '' : settings.css;
  if (css !== lastCss) { style.textContent = css; lastCss = css; }
}
// VS Code reloads contributed scripts on content changes. Dispose earlier
// observers so one preview never accumulates listeners across edits.
window.__elegantNativeCleanup?.();
const contentObserver = new MutationObserver(apply);
contentObserver.observe(document.querySelector('.markdown-body') || document.body, { childList: true, subtree: true });
const themeObserver = new MutationObserver(apply);
themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
const forced = matchMedia('(forced-colors: active)');
forced.addEventListener('change', apply);
window.__elegantNativeCleanup = () => { contentObserver.disconnect(); themeObserver.disconnect(); forced.removeEventListener('change', apply); };
apply();
