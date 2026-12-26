(function () {
  'use strict';
  var MD = window.MD, $ = function (id) { return document.getElementById(id); }, KEY = 'md-notes', notes = null, cur = null, tag = '', saveT = null;
  var WELCOME = '# Welcome to Markdown Notes\n\nWrite on the left, see it on the right. Add #tags anywhere to group notes.\n\n## Quick guide\n\n- **bold**, *italic*, ~~strike~~ and `code`\n- [ ] a task\n- [x] a finished task\n- [a link](https://github.com/itsmefaijas)\n\n> Notes are saved automatically in this browser.\n\n| Shortcut | What it does |\n|---|---|\n| Ctrl + B | Bold the selection |\n| Ctrl + I | Italic |\n\n#welcome';
  function load() { try { var n = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(n)) return n; } catch (e) {} return [{ id: 'n1', text: WELCOME, updated: Date.now(), pinned: false }]; }
  notes = load();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) { $('info').textContent = 'Could not save: browser storage is full.'; } }
  function note() { return notes.filter(function (n) { return n.id === cur; })[0]; }
  function when(ms) { var d = new Date(ms); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function renderList() {
    var shown = MD.search(notes, $('q').value, tag), ul = $('list'); ul.textContent = '';
    shown.forEach(function (n) { var li = document.createElement('li'); li.className = n.id === cur ? 'on' : ''; li.tabIndex = 0; li.textContent = (n.pinned ? '📌 ' : '') + MD.title(n.text); var s = document.createElement('small'); s.textContent = when(n.updated); li.appendChild(s); li.onclick = function () { open(n.id); }; li.onkeydown = function (e) { if (e.key === 'Enter') open(n.id); }; ul.appendChild(li); });
    if (!shown.length) { var li = document.createElement('li'); li.textContent = 'No notes found.'; ul.appendChild(li); }
    var all = {}; notes.forEach(function (n) { MD.tags(n.text).forEach(function (t) { all[t] = (all[t] || 0) + 1; }); });
    var tb = $('tags'); tb.textContent = ''; Object.keys(all).sort().forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.textContent = '#' + t + ' ' + all[t]; b.setAttribute('aria-pressed', String(tag === t)); b.onclick = function () { tag = tag === t ? '' : t; renderList(); }; tb.appendChild(b); });
  }
  function renderNote() {
    var n = note(); if (!n) return; $('title').textContent = MD.title(n.text); $('view').innerHTML = MD.render(n.text); $('pin').textContent = n.pinned ? 'Unpin' : 'Pin';
    var words = (n.text.match(/\S+/g) || []).length; $('info').textContent = words + ' words · ' + n.text.length + ' characters · saved ' + when(n.updated);
  }
  function open(id) { cur = id; var n = note(); $('ed').value = n.text; renderNote(); renderList(); }
  function create(text) { var n = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: text, updated: Date.now(), pinned: false }; notes.push(n); persist(); open(n.id); return n; }
  function download(name, data, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('ed').addEventListener('input', function () { var n = note(); if (!n) return; n.text = $('ed').value; n.updated = Date.now(); renderNote(); clearTimeout(saveT); saveT = setTimeout(function () { persist(); renderList(); }, 300); });
  $('ed').addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || (e.key !== 'b' && e.key !== 'i')) return; e.preventDefault();
    var ed = $('ed'), m = e.key === 'b' ? '**' : '*', s = ed.selectionStart, t = ed.selectionEnd, v = ed.value;
    ed.value = v.slice(0, s) + m + v.slice(s, t) + m + v.slice(t); ed.selectionStart = s + m.length; ed.selectionEnd = t + m.length; ed.dispatchEvent(new Event('input'));
  });
  $('new').onclick = function () { tag = ''; $('q').value = ''; create('# New note\n\n'); try { $('ed').focus(); } catch (e) {} };
  $('q').oninput = renderList;
  $('mode').onchange = function () { $('panes').className = 'panes' + ($('mode').value === 'split' ? '' : ' ' + $('mode').value); };
  $('pin').onclick = function () { var n = note(); n.pinned = !n.pinned; persist(); renderNote(); renderList(); };
  $('del').onclick = function () { var n = note(); if (!n || !window.confirm('Delete "' + MD.title(n.text) + '"?')) return; notes = notes.filter(function (x) { return x !== n; }); if (!notes.length) notes.push({ id: 'n' + Date.now(), text: '# New note\n\n', updated: Date.now(), pinned: false }); persist(); open(MD.search(notes, '', '')[0].id); };
  $('dl').onclick = function () { var n = note(); download(MD.filename(n.text), n.text, 'text/markdown'); };
  $('zip').onclick = function () { download('markdown-notes.zip', window.Zip.zip(notes.map(function (n) { return { name: MD.filename(n.text), data: n.text }; })), 'application/zip'); };
  $('imp').onchange = function () {
    var files = Array.prototype.slice.call(this.files), done = 0;
    files.forEach(function (f) { var r = new FileReader(); r.onload = function () { var t = String(r.result); if (!/^#/.test(t.trim())) t = '# ' + f.name.replace(/\.(md|markdown|txt)$/i, '') + '\n\n' + t; create(t); if (++done === files.length) $('info').textContent = 'Imported ' + done + ' note' + (done === 1 ? '' : 's') + '.'; }; r.readAsText(f); });
    this.value = '';
  };
  open(MD.search(notes, '', '')[0].id);
})();
