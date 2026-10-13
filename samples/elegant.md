# Elegant Markdown

A quiet, editorial reading experience. This document exercises typography, rich
content, and GitHub-style task lists in the Elegant Markdown preview. Switch themes or choose Customize to make it yours.

## Words and hierarchy

Paragraphs support **strong emphasis**, *italic emphasis*, ~~deleted text~~,
`inline code`, [a local link](#tasks), and an autolink: <https://code.visualstudio.com>.
This long paragraph should remain easy to read in a narrow preview beside the
source editor. Its lines wrap naturally and preserve Elegant Markdown's comfortable rhythm
without causing the entire document to scroll sideways. A long token also wraps:
elegant_readability_without_page_overflow_abcdefghijklmnopqrstuvwxyz_0123456789_abcdefghijklmnopqrstuvwxyz_0123456789.

### Third-level heading

A short paragraph beneath a smaller heading.

#### Fourth-level heading

##### Fifth-level heading

###### Sixth-level heading

<p><mark>Highlighted text</mark>, <small>a small note</small>, and <kbd>⌘</kbd> + <kbd>K</kbd>.</p>

## Ordinary lists

- A regular bullet keeps its marker.
- A regular bullet with two children:
  - Nested regular bullet.
  - Another nested regular bullet.

1. First numbered item.
2. Second numbered item.
   1. Nested numbered item.
   2. Another nested numbered item.

## Tasks

Click a checkbox in the Elegant Markdown preview to update this source document.
Use Undo in the source editor to reverse a change, and save as usual.

- [ ] Unchecked task.
- [x] Completed task.
- [X] Uppercase completed task.
- [ ] A long task label with **emphasis**, a [link](#tasks), and `inline code` that
  wraps across several lines when the preview pane is narrow, while preserving
  alignment with the text of the first line and leaving the checkbox in its gutter.
- [x] Completed parent task.
  - [ ] Unchecked child of completed parent.
  - [x] Completed child.
    - [ ] Deep nested task.
  - An ordinary child still has a bullet.
    1. An ordinary numbered grandchild.

### Mixed list

- An ordinary item inside a mixed list.
- [ ] A task item inside the same mixed list.
- Another ordinary item still has a marker.

### Numbered tasks

1. [ ] Task in an ordered list.
2. [x] Completed task in an ordered list.
3. Ordinary numbered sibling keeps its number.

### Loose tasks and multiple paragraphs

- [ ] Loose unchecked task with a first paragraph that spans multiple source lines
  and may wrap in the rendered preview.

  A second paragraph belonging to the same task. It starts at the text column,
  not beneath the checkbox.

  - [ ] Nested loose task.

    Its additional paragraph also remains aligned.

- [x] Loose completed task with **strong text** and a [link](#tasks).

  Supporting content remains readable and can include nested Markdown elements.

  > A quotation within the task.

  ```text
  A code block within the task.
  ```

## Quotations

> Good typography makes room for the words.
>
> A second paragraph in the quotation, with **emphasis** and a [link](#tasks).
>
> - A regular quoted list.
> - [ ] A quoted task.
> - [x] A completed quoted task.

## Code

```javascript
function greet(name) {
  return `Welcome to Elegant Markdown, ${name}`;
}
console.log(greet("reader"));
```

```text
An intentionally long preformatted line: abcdefghijklmnopqrstuvwxyz 0123456789 abcdefghijklmnopqrstuvwxyz 0123456789 abcdefghijklmnopqrstuvwxyz 0123456789 abcdefghijklmnopqrstuvwxyz 0123456789
```

## Tables

| Element | Treatment | Mode |
| :--- | :--- | ---: |
| Headings | Editorial serif | Light |
| Paragraphs | Local sans serif | Dark |
| Tasks | Green checks | Both |

| First column | Second column | Third column | Fourth column | Fifth column | Sixth column | Seventh column | Eighth column | Ninth column | Tenth column |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Typography | Paragraphs | Quotations | Inline code | Numbered lists | Nested tasks | Local images | Long content | Light theme | Dark theme |

## Images and details

![An Elegant Markdown editorial sample in cream and green](atelier.svg)

<details>
<summary>Expandable note — focus with Tab and toggle with Enter</summary>

This content supports paragraphs, **emphasis**, and [links](#tasks).

- A regular bullet inside details.
- [ ] A task inside details.
- [x] A completed task inside details.

</details>

---

End of the sample. All fonts and image assets are local.
