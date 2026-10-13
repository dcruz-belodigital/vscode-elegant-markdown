import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createRenderer, taskEdit } = require('../src/markdown.cjs');
const md = createRenderer();
const render = source => { const env = {}; const html = md.render(source, env); return { html, ...env }; };

test('tight, loose, nested, quoted, ordered, empty, and uppercase tasks map to the exact source character', () => {
  const source = '- [ ] Parent\n  - [X] Child\n\n  Extra paragraph\n\n> > 1. [x] Quoted numbered task\n\n- > - [ ] Quote inside list\n\n- - [ ] List inside list\n\n- [ ]';
  const { html, tasks } = render(source);
  assert.equal(Object.keys(tasks).length, 6);
  const lines = source.split('\n');
  for (const task of Object.values(tasks)) {
    assert.equal(task.source, lines[task.line]);
    assert.equal(lines[task.line][task.column - 1], '[');
    assert.equal(lines[task.line][task.column + 1], ']');
    assert.equal(task.checked, /[xX]/.test(lines[task.line][task.column]));
    const edit = taskEdit(task, task.source, !task.checked);
    assert.equal(edit.text, task.checked ? ' ' : 'x');
    assert.equal(edit.column, task.column);
  }
  assert.match(html, /<p data-source-line="0"><input/);
  assert.match(html, /aria-label="Task"/);
  assert.equal((html.match(/type="checkbox"/g) || []).length, 6);
});

test('CRLF, tabs, alternate list markers, and repeated labels retain precise source positions', () => {
  const source = '+ [ ] Duplicate\r\n\t* [x] Duplicate\r\n\r\n2) [ ] Duplicate';
  const { tasks } = render(source);
  assert.equal(Object.keys(tasks).length, 3);
  assert.deepEqual(Object.values(tasks).map(task => [task.line, task.column]), [[0, 3], [1, 4], [3, 4]]);
});

test('code, HTML inputs, escaped markers, and normal text are never editable tasks', () => {
  const { tasks, html } = render('```md\n- [ ] Code\n```\n\n    - [x] Indented code\n\n- \\[ ] Escaped\n- Text [ ] Inline\n\n[ ] Paragraph\n\n<input type="checkbox">');
  assert.equal(tasks, undefined);
  assert.match(html, /Code/);
});

test('task labels keep links, emphasis, inline code, continuation lines, and children', () => {
  const { html, tasks } = render('- [ ] **Bold** and [a link](https://example.com) with `code`\n  continued text\n  - Ordinary child\n- Normal sibling');
  assert.equal(Object.keys(tasks).length, 1);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /continued text/);
  assert.match(html, /<li data-source-line="2">Ordinary child/);
});

test('a task edit refuses a changed source, invalid request, or already-matching state', () => {
  const { tasks } = render('- [X] Done');
  const task = Object.values(tasks)[0];
  assert.equal(taskEdit(task, '- [X] Changed label', false), undefined);
  assert.equal(taskEdit(task, task.source, true), undefined);
  assert.equal(taskEdit(task, task.source, 'false'), undefined);
  assert.equal(taskEdit({ ...task, column: 99 }, task.source, false), undefined);
  assert.equal(taskEdit(task, task.source, false).text, ' ');
});

test('task labels cannot inject HTML attributes', () => {
  const { html } = render('- [ ] " onfocus="alert(1) <script>bad()</script>');
  assert.match(html, /aria-label="&quot; onfocus=&quot;/);
});

test('heading anchors support Unicode and duplicates; tables and details render', () => {
  const { html, outline } = render('# **Olá mundo**\n\n## Repeat\n\n## Repeat\n\n| A | B |\n| - | - |\n| One | Two |\n\n<details><summary>More</summary>Text</details>');
  assert.deepEqual(outline.map(item => item.id), ['olá-mundo', 'repeat', 'repeat-1']);
  assert.match(html, /<table/);
  assert.match(html, /<details>/);
});

test('a read-only preview disables rendered tasks', () => {
  assert.match(md.render('- [ ] Pending', { tasksEnabled: false }), / disabled>/);
});
