# Markdown Notes

A private notes app that runs in your browser. Write in Markdown and see the formatted note beside it as you type. Group notes with #tags, pin the important ones, search everything, and download your notes as `.md` files whenever you like.

**Live demo:** https://itsmefaijas.github.io/markdown-notes/

## Features

- Live preview: headings, bold, italic, strikethrough, code and code blocks, lists, task lists, quotes, tables, links and images
- Safe preview: any raw HTML you type is shown as text and only http(s) and mailto links work
- Formatting toolbar (headings, lists, tasks, links, code, quotes, tables, dividers, today's date) and Ctrl/Cmd + K for a link
- Tick task boxes right in the preview; lists continue when you press Enter
- Link notes with `[[Note title]]`: click to open (or create) the note, and see which notes link back
- Outline of headings you can click, word count and reading time
- Today's note in one click, plus templates for meetings, to-do lists, recipes and ideas
- Earlier versions of each note (kept as you write, or with Ctrl/Cmd + S) that you can restore
- Deleted notes go to a trash you can restore from for 30 days
- Download a note as a styled HTML page, print it, focus mode and text size
- Sort by last edited, newest or title
- #tags (English, Arabic and Malayalam letters) become filters in the sidebar
- Search, pin, delete; newest and pinned notes first
- Ctrl/Cmd + B and Ctrl/Cmd + I for bold and italic
- Write-only, preview-only or side-by-side view
- Download one note as `.md`, all notes as a ZIP, or import `.md` / `.txt` files
- Autosaves in your browser; nothing is uploaded

## Use the renderer

```js
const MD = require('./md.js');
MD.render('# Hello **world**'); // '<h1>Hello <strong>world</strong></h1>'
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
