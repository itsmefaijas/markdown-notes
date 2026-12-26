# Markdown Notes

A private notes app that runs in your browser. Write in Markdown and see the formatted note beside it as you type. Group notes with #tags, pin the important ones, search everything, and download your notes as `.md` files whenever you like.

**Live demo:** https://itsmefaijas.github.io/markdown-notes/

## Features

- Live preview: headings, bold, italic, strikethrough, code and code blocks, lists, task lists, quotes, tables, links and images
- Safe preview: any raw HTML you type is shown as text and only http(s) and mailto links work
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

MIT © Faijas Thacharakkal
