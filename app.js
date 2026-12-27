(function () {
  'use strict';
  var MD = window.MD, $ = function (id) { return document.getElementById(id); }, KEY = 'md-notes', notes = null, cur = null, tag = '', saveT = null;
  var WELCOME = '# Welcome to Markdown Notes\n\nWrite on the left, see it on the right. Add #tags anywhere to group notes.\n\n## Quick guide\n\n- **bold**, *italic*, ~~strike~~ and `code`\n- [ ] a task\n- [x] a finished task\n- [a link](https://github.com/itsmefaijas)\n\n> Notes are saved automatically in this browser.\n\n| Shortcut | What it does |\n|---|---|\n| Ctrl + B | Bold the selection |\n| Ctrl + I | Italic |\n\n#welcome';
  function load() { try { var n = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(n)) return n; } catch (e) {} return [{ id: 'n1', text: WELCOME, updated: Date.now(), pinned: false }]; }
  notes = load();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) { $('info').textContent = 'Could not save: browser storage is full.'; } }
  function note() { return notes.filter(function (n) { return n.id === cur; })[0]; }
  function when(ms) { var d = new Date(ms); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  var TK = 'md-notes-trash', trash = (function () { try { return JSON.parse(localStorage.getItem(TK)) || []; } catch (e) { return []; } })();
  function saveTrash() { try { localStorage.setItem(TK, JSON.stringify(trash)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function sorted(list) { var k = $('sort').value; if (k === 'title') return list.slice().sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || MD.title(a.text).localeCompare(MD.title(b.text)); }); if (k === 'created') return list.slice().sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.created || 0) - (a.created || 0); }); return list; }
  function renderList() {
    var shown = sorted(MD.search(notes, $('q').value, tag)), ul = $('list'); ul.textContent = '';
    shown.forEach(function (n) { var li = document.createElement('li'); li.className = n.id === cur ? 'on' : ''; li.tabIndex = 0; li.textContent = (n.pinned ? '📌 ' : '') + MD.title(n.text); var s = document.createElement('small'); s.textContent = when(n.updated); li.appendChild(s); li.onclick = function () { open(n.id); }; li.onkeydown = function (e) { if (e.key === 'Enter') open(n.id); }; ul.appendChild(li); });
    if (!shown.length) { var li = document.createElement('li'); li.textContent = 'No notes found.'; ul.appendChild(li); }
    var all = {}; notes.forEach(function (n) { MD.tags(n.text).forEach(function (t) { all[t] = (all[t] || 0) + 1; }); });
    $('trashN').textContent = trash.length; var tl = $('trash'); tl.textContent = ''; trash.slice().reverse().forEach(function (t) { var li = document.createElement('li'), b = document.createElement('button'); li.textContent = MD.title(t.text) + ' '; b.type = 'button'; b.textContent = 'Restore'; b.onclick = function () { trash = trash.filter(function (x) { return x !== t; }); saveTrash(); delete t.deletedAt; notes.push(t); persist(); open(t.id); }; li.appendChild(b); tl.appendChild(li); });
    var tb = $('tags'); tb.textContent = ''; Object.keys(all).sort().forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.textContent = '#' + t + ' ' + all[t]; b.setAttribute('aria-pressed', String(tag === t)); b.onclick = function () { tag = tag === t ? '' : t; renderList(); }; tb.appendChild(b); });
  }
  function renderNote() {
    var n = note(); if (!n) return; $('title').textContent = MD.title(n.text); $('view').innerHTML = MD.render(n.text, { tasks: true, ids: true, wiki: true }); $('pin').textContent = n.pinned ? 'Unpin' : 'Pin';
    Array.prototype.forEach.call($('view').querySelectorAll('a.wl'), function (a) { if (!MD.findByTitle(notes, a.dataset.note)) a.classList.add('missing'); });
    var st = MD.stats(n.text), tc = MD.taskCount(n.text); $('info').textContent = st.words + ' words · ' + st.chars + ' characters · ' + st.minutes + ' min read' + (tc.total ? ' · tasks ' + tc.done + '/' + tc.total : '') + ' · saved ' + when(n.updated);
    var ol = $('outline'); ol.textContent = ''; MD.outline(n.text).forEach(function (o) { var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + o.id; a.textContent = o.text; li.style.marginLeft = (o.level - 1) * 0.8 + 'rem'; a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(o.id); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }; li.appendChild(a); ol.appendChild(li); }); if (!ol.children.length) ol.appendChild(Object.assign(document.createElement('li'), { textContent: 'Add # headings to see an outline.' }));
    var bl = $('back'); bl.textContent = ''; MD.backlinks(notes.filter(function (x) { return x !== n; }), MD.title(n.text)).forEach(function (b) { var li = document.createElement('li'), a = document.createElement('a'); a.href = '#'; a.textContent = MD.title(b.text); a.onclick = function (e) { e.preventDefault(); open(b.id); }; li.appendChild(a); bl.appendChild(li); }); if (!bl.children.length) bl.appendChild(Object.assign(document.createElement('li'), { textContent: 'No notes link here yet.' }));
    var hs = $('hist'); if (hs.dataset.for !== n.id || +hs.dataset.n !== (n.hist || []).length) { hs.dataset.for = n.id; hs.dataset.n = (n.hist || []).length; hs.length = 1; (n.hist || []).slice().reverse().forEach(function (v, i) { var o = document.createElement('option'); o.value = String((n.hist.length - 1) - i); o.textContent = when(v.at) + ' · ' + MD.stats(v.text).words + ' words'; hs.appendChild(o); }); }
  }
  function open(id) { cur = id; var n = note(); $('ed').value = n.text; renderNote(); renderList(); }
  function snapshot(n, force) { n.hist = n.hist || []; var last = n.hist[n.hist.length - 1]; if (last && last.text === n.text) return; if (!force && last && Date.now() - last.at < 120000) return; n.hist.push({ at: Date.now(), text: n.text }); n.hist = n.hist.slice(-15); }
  function create(text) { var n = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: text, updated: Date.now(), created: Date.now(), pinned: false }; notes.push(n); persist(); open(n.id); return n; }
  function download(name, data, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('ed').addEventListener('input', function () { var n = note(); if (!n) return; n.text = $('ed').value; n.updated = Date.now(); renderNote(); clearTimeout(saveT); saveT = setTimeout(function () { snapshot(n); persist(); renderList(); }, 300); });
  $('ed').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) { var ed0 = $('ed'), p0 = ed0.selectionStart; if (p0 === ed0.selectionEnd) { var v0 = ed0.value, ls = v0.lastIndexOf('\n', p0 - 1) + 1, le = v0.indexOf('\n', p0); if (le < 0) le = v0.length; if (p0 === le) { var c = MD.continueList(v0.slice(ls, le)); if (c) { e.preventDefault(); if (c.clear) { ed0.value = v0.slice(0, ls) + v0.slice(le); ed0.selectionStart = ed0.selectionEnd = ls; } else { ed0.value = v0.slice(0, p0) + '\n' + c.next + v0.slice(p0); ed0.selectionStart = ed0.selectionEnd = p0 + 1 + c.next.length; } ed0.dispatchEvent(new Event('input')); return; } } } }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); fmt('link'); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); var ns = note(); if (ns) { snapshot(ns, true); persist(); renderNote(); $('info').textContent += ' · version kept'; } return; }
    if (!(e.ctrlKey || e.metaKey) || (e.key !== 'b' && e.key !== 'i')) return; e.preventDefault();
    var ed = $('ed'), m = e.key === 'b' ? '**' : '*', s = ed.selectionStart, t = ed.selectionEnd, v = ed.value;
    ed.value = v.slice(0, s) + m + v.slice(s, t) + m + v.slice(t); ed.selectionStart = s + m.length; ed.selectionEnd = t + m.length; ed.dispatchEvent(new Event('input'));
  });
  function fmt(a) {
    var ed = $('ed'), s0 = ed.selectionStart, e0 = ed.selectionEnd, v = ed.value, sel = v.slice(s0, e0), ls = v.lastIndexOf('\n', s0 - 1) + 1, ins = null, wrap = null, line = null;
    if (a === 'b') wrap = ['**', '**']; else if (a === 'i') wrap = ['*', '*']; else if (a === 's') wrap = ['~~', '~~']; else if (a === 'code') wrap = sel.indexOf('\n') >= 0 ? ['```\n', '\n```'] : ['`', '`']; else if (a === 'wiki') wrap = ['[[', ']]'];
    else if (a === 'link') { wrap = ['[', '](https://)']; } else if (a === 'h') line = '## '; else if (a === 'ul') line = '- '; else if (a === 'ol') line = '1. '; else if (a === 'task') line = '- [ ] '; else if (a === 'quote') line = '> ';
    else if (a === 'table') ins = '\n| Column | Column |\n|---|---|\n| | |\n'; else if (a === 'hr') ins = '\n---\n'; else if (a === 'date') ins = today();
    if (wrap) { ed.value = v.slice(0, s0) + wrap[0] + sel + wrap[1] + v.slice(e0); ed.selectionStart = s0 + wrap[0].length; ed.selectionEnd = s0 + wrap[0].length + sel.length; }
    else if (line) { var block = v.slice(ls, e0), nb = block.split('\n').map(function (l) { return line + l; }).join('\n'); ed.value = v.slice(0, ls) + nb + v.slice(e0); ed.selectionStart = ed.selectionEnd = ls + nb.length; }
    else if (ins) { ed.value = v.slice(0, s0) + ins + v.slice(e0); ed.selectionStart = ed.selectionEnd = s0 + ins.length; }
    ed.dispatchEvent(new Event('input')); try { ed.focus(); } catch (x) {}
  }
  Array.prototype.forEach.call($('tb').querySelectorAll('button'), function (b) { b.onclick = function () { fmt(b.dataset.a); }; });
  $('view').addEventListener('click', function (e) {
    var t = e.target; if (t.matches && t.matches('input[data-task]')) { var n = note(); n.text = MD.toggleTask(n.text, +t.dataset.task); n.updated = Date.now(); $('ed').value = n.text; persist(); renderNote(); return; }
    if (t.closest && t.closest('a.wl')) { e.preventDefault(); var name = t.closest('a.wl').dataset.note, found = MD.findByTitle(notes, name); if (found) open(found.id); else create('# ' + name + '\n\n'); }
  });
  $('daily').onclick = function () { var d = today(), ex = MD.findByTitle(notes, d); tag = ''; $('q').value = ''; if (ex) open(ex.id); else create(MD.fromTemplate('daily', d)); };
  $('tplSel').onchange = function () { var k = $('tplSel').value; $('tplSel').value = ''; if (k) { tag = ''; $('q').value = ''; create(MD.fromTemplate(k, today())); } };
  $('sort').onchange = renderList;
  $('html').onclick = function () { var n = note(); download(MD.filename(n.text).replace(/\.md$/, '.html'), MD.toHTML(n.text), 'text/html'); };
  $('prt').onclick = function () { window.print(); };
  $('focusB').onclick = function () { var on = document.body.classList.toggle('focus'); $('focusB').setAttribute('aria-pressed', String(on)); };
  $('fs').oninput = function () { $('ed').style.fontSize = $('view').style.fontSize = $('fs').value + 'px'; try { localStorage.setItem('md-notes-fs', $('fs').value); } catch (e) {} };
  try { var fsv = localStorage.getItem('md-notes-fs'); if (fsv) { $('fs').value = fsv; $('fs').oninput(); } } catch (e) {}
  $('restoreV').onclick = function () { var n = note(), i = $('hist').value; if (i === '' || !n.hist || !n.hist[+i]) return; snapshot(n, true); n.text = n.hist[+i].text; n.updated = Date.now(); $('ed').value = n.text; persist(); renderNote(); renderList(); $('info').textContent = 'Earlier version restored. Your text before that is kept as a version too.'; };
  $('emptyTrash').onclick = function () { if (trash.length && window.confirm('Delete ' + trash.length + ' notes in the trash for good?')) { trash = []; saveTrash(); renderList(); } };
  $('new').onclick = function () { tag = ''; $('q').value = ''; create('# New note\n\n'); try { $('ed').focus(); } catch (e) {} };
  $('q').oninput = renderList;
  $('mode').onchange = function () { $('panes').className = 'panes' + ($('mode').value === 'split' ? '' : ' ' + $('mode').value); };
  $('pin').onclick = function () { var n = note(); n.pinned = !n.pinned; persist(); renderNote(); renderList(); };
  $('del').onclick = function () { var n = note(); if (!n) return; notes = notes.filter(function (x) { return x !== n; }); n.deletedAt = Date.now(); trash.push(n); trash = trash.filter(function (t) { return Date.now() - t.deletedAt < 30 * 864e5; }).slice(-100); saveTrash(); if (!notes.length) notes.push({ id: 'n' + Date.now(), text: '# New note\n\n', updated: Date.now(), pinned: false }); persist(); open(MD.search(notes, '', '')[0].id); $('info').textContent = 'Moved to the trash. You can restore it from the sidebar for 30 days.'; };
  $('dl').onclick = function () { var n = note(); download(MD.filename(n.text), n.text, 'text/markdown'); };
  $('zip').onclick = function () { download('markdown-notes.zip', window.Zip.zip(notes.map(function (n) { return { name: MD.filename(n.text), data: n.text }; })), 'application/zip'); };
  $('imp').onchange = function () {
    var files = Array.prototype.slice.call(this.files), done = 0;
    files.forEach(function (f) { var r = new FileReader(); r.onload = function () { var t = String(r.result); if (!/^#/.test(t.trim())) t = '# ' + f.name.replace(/\.(md|markdown|txt)$/i, '') + '\n\n' + t; create(t); if (++done === files.length) $('info').textContent = 'Imported ' + done + ' note' + (done === 1 ? '' : 's') + '.'; }; r.readAsText(f); });
    this.value = '';
  };
  open(MD.search(notes, '', '')[0].id);
})();
