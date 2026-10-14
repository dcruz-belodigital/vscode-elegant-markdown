import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const MarkdownIt = require('markdown-it');
const { taskPlugin, findMarker } = require('../src/markdown.cjs');
const md = new MarkdownIt({ html: true }).use(taskPlugin);
const checkboxes = html => html.match(/<input class="task-list-item-checkbox"[^>]*>/g) || [];

test('tight, loose, nested, quoted, ordered, empty, and uppercase tasks render read-only', () => {
  const html = md.render('- [ ] Parent\n  - [X] Child\n\n  Extra paragraph\n\n> > 1. [x] Quoted numbered task\n\n- > - [ ] Quote inside list\n\n- - [ ] List inside list\n\n- [ ]');
  const boxes = checkboxes(html);
  assert.equal(boxes.length, 6);
  assert.ok(boxes.every(box => / disabled>$/.test(box)));
  assert.equal(boxes.filter(box => / checked /.test(box)).length, 2);
  assert.match(html, /aria-label="Task"/);
  assert.match(html, /<li class="task-list-item">/);
  assert.doesNotMatch(html, /contains-task-list contains-task-list/);
});

test('CRLF, tabs, and alternate list markers are recognized', () => {
  assert.equal(checkboxes(md.render('+ [ ] One\r\n\t* [x] Two\r\n\r\n2) [ ] Three')).length, 3);
  assert.deepEqual(findMarker('  - [x] Done'), { column: 5, checked: true });
  assert.equal(findMarker('Text - [ ] not a task'), undefined);
});

test('code, HTML inputs, escaped markers, and normal text never become tasks', () => {
  const html = md.render('```md\n- [ ] Code\n```\n\n    - [x] Indented code\n\n- \\[ ] Escaped\n- Text [ ] Inline\n\n[ ] Paragraph\n\n<input type="checkbox">');
  assert.equal(checkboxes(html).length, 0);
  assert.doesNotMatch(html, /task-list-item/);
});

test('task labels keep links, emphasis, inline code, continuation lines, and children', () => {
  const html = md.render('- [ ] **Bold** and [a link](https://example.com) with `code`\n  continued text\n  - Ordinary child\n- Normal sibling');
  assert.equal(checkboxes(html).length, 1);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /continued text/);
  assert.match(html, /<li>Ordinary child/);
});

test('task labels cannot inject HTML attributes', () => {
  assert.match(md.render('- [ ] " onfocus="alert(1) <script>bad()</script>'), /aria-label="&quot; onfocus=&quot;/);
});
