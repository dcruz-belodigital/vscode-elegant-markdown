'use strict';
const MarkdownIt = require('markdown-it');

// Only parsed Markdown list items become editable tasks, never code or HTML.
function taskPlugin(md, { interactive = true } = {}) {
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
      if (!Number.isInteger(line)) continue;
      const marker = findMarker(lines[line]);
      if (!marker) continue;
      const checked = inline.content[1].toLowerCase() === 'x';
      const id = `${line}:${marker.column}`;
      const label = inline.content.slice(3).trimStart();
      const checkbox = new state.Token('html_inline', '', 0);
      const safeLabel = md.utils.escapeHtml(label.replace(/[*_`~]/g, '') || 'Task');
      checkbox.content = `<input class="task-list-item-checkbox" type="checkbox" data-task-id="${id}" aria-label="${safeLabel}"${checked ? ' checked' : ''}${interactive && state.env.tasksEnabled !== false ? '' : ' disabled'}> `;
      inline.content = label;
      const children = [];
      md.inline.parse(label, md, state.env, children);
      inline.children = [checkbox, ...children];
      token.attrJoin('class', 'task-list-item');
      parents.at(-1)?.attrJoin('class', 'contains-task-list');
      (state.env.tasks ||= {})[id] = { line, column: marker.column, checked, source: lines[line] };
    }
  });
  return md;
}

function findMarker(source) {
  if (typeof source !== 'string') return undefined;
  const match = /(?:[-+*]|\d{1,9}[.)])[ \t]+\[([ xX])\](?=[ \t]|$)/.exec(source);
  if (!match || !/^[\s>]*(?:(?:[-+*]|\d{1,9}[.)])[\s>]*)*$/.test(source.slice(0, match.index))) return undefined;
  return { column: match.index + match[0].lastIndexOf('[') + 1, checked: match[1].toLowerCase() === 'x' };
}

function taskEdit(task, source, checked) {
  if (!task || typeof checked !== 'boolean' || task.source !== source) return undefined;
  if (!Number.isInteger(task.column) || source[task.column - 1] !== '[' || source[task.column + 1] !== ']' || !/[ xX]/.test(source[task.column])) return undefined;
  if (task.checked === checked) return undefined;
  return { column: task.column, text: checked ? 'x' : ' ' };
}

function slug(text) {
  return text.toLowerCase().trim().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');
}

function createRenderer() {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false }).use(taskPlugin);
  md.core.ruler.after('elegant-tasks', 'elegant-headings', state => {
    const seen = new Set();
    state.env.outline = [];
    for (let i = 0; i < state.tokens.length; i++) {
      const token = state.tokens[i];
      if (token.map && token.nesting === 1) token.attrSet('data-source-line', String(token.map[0]));
      if (token.type !== 'heading_open') continue;
      const inline = state.tokens[i + 1];
      const title = (inline.children || []).map(child => child.type === 'image' ? child.content : ['text', 'code_inline'].includes(child.type) ? child.content : '').join('');
      const raw = slug(title) || 'section';
      const base = raw.startsWith('em-') ? `section-${raw}` : raw;
      let id = base, suffix = 1;
      while (seen.has(id)) id = `${base}-${suffix++}`;
      seen.add(id);
      token.attrSet('id', id);
      state.env.outline.push({ id, title, level: Number(token.tag.slice(1)) });
    }
  });
  const image = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, i, options, env, self) => {
    const src = tokens[i].attrGet('src');
    if (env.resolveImage) tokens[i].attrSet('src', env.resolveImage(src));
    return image(tokens, i, options, env, self);
  };
  return md;
}

module.exports = { createRenderer, taskPlugin, findMarker, taskEdit, slug };
