'use strict';

// VS Code's built-in preview has no task lists. Render parsed Markdown list
// items as read-only checkboxes, never code or HTML.
function taskPlugin(md) {
  md.core.ruler.after('inline', 'elegant-tasks', state => {
    const lines = state.src.split(/\r?\n/);
    const parents = [];
    for (let i = 0; i < state.tokens.length; i++) {
      const token = state.tokens[i];
      if (token.type === 'bullet_list_open' || token.type === 'ordered_list_open') parents.push(token);
      if (token.type === 'bullet_list_close' || token.type === 'ordered_list_close') parents.pop();
      if (token.type !== 'list_item_open') continue;
      const inline = state.tokens[i + 2];
      if (state.tokens[i + 1]?.type !== 'paragraph_open' || inline?.type !== 'inline' || !/^\[([ xX])\](?:[ \t]+|$)/.test(inline.content)) continue;
      const line = token.map?.[0];
      if (!Number.isInteger(line) || !findMarker(lines[line])) continue;
      const checked = inline.content[1].toLowerCase() === 'x';
      const label = inline.content.slice(3).trimStart();
      const checkbox = new state.Token('html_inline', '', 0);
      const safeLabel = md.utils.escapeHtml(label.replace(/[*_`~]/g, '') || 'Task');
      checkbox.content = `<input class="task-list-item-checkbox" type="checkbox" aria-label="${safeLabel}"${checked ? ' checked' : ''} disabled> `;
      inline.content = label;
      const children = [];
      md.inline.parse(label, md, state.env, children);
      inline.children = [checkbox, ...children];
      token.attrJoin('class', 'task-list-item');
      const list = parents.at(-1);
      if (list && !list.attrGet('class')?.split(' ').includes('contains-task-list')) list.attrJoin('class', 'contains-task-list');
    }
  });
  return md;
}

// Confirms the source line really starts with a list marker and task box,
// so escaped or indented-code look-alikes are left alone.
function findMarker(source) {
  if (typeof source !== 'string') return undefined;
  const match = /(?:[-+*]|\d{1,9}[.)])[ \t]+\[([ xX])\](?=[ \t]|$)/.exec(source);
  if (!match || !/^[\s>]*(?:(?:[-+*]|\d{1,9}[.)])[\s>]*)*$/.test(source.slice(0, match.index))) return undefined;
  return { column: match.index + match[0].lastIndexOf('[') + 1, checked: match[1].toLowerCase() === 'x' };
}

module.exports = { taskPlugin, findMarker };
