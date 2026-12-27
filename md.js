/* Small, safe Markdown to HTML renderer (all raw HTML is escaped) plus note helpers. Browser: window.MD. Node: require('./md.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function safeUrl(u) { u = u.trim(); return /^(https?:\/\/|mailto:|#)/i.test(u) ? u : null; }
  function inline(s, o) {
    var codes = []; s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, u) { var x = safeUrl(u.replace(/&amp;/g, '&')); return x && /^https?:/i.test(x) ? '<img alt="' + alt + '" src="' + esc(x) + '">' : m; });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) { var x = safeUrl(u.replace(/&amp;/g, '&')); return x ? '<a href="' + esc(x) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>' : t; });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, pre, u) { return pre + '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; });
    if (o && o.wiki) s = s.replace(/\[\[([^\]|]{1,80})\]\]/g, function (_, t) { return '<a href="#" class="wl" data-note="' + t.replace(/"/g, '&quot;') + '">' + t + '</a>'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|\s)#([\w\u0600-\u06FF\u0D00-\u0D7F-]+)/g, '$1<span class="tag">#$2</span>');
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + esc(codes[+i]) + '</code>'; });
  }
  function render(src, o) {
    o = o || null; if (o && !o._t) o._t = { n: 0, ids: {} };
    var lines = String(src).replace(/\r\n?/g, '\n').split('\n'), out = [], i = 0, para = [], inl = function (x) { return inline(x, o); };
    function flush() { if (para.length) { out.push('<p>' + para.map(inl).join('<br>') + '</p>'); para = []; } }
    while (i < lines.length) {
      var l = lines[i], m;
      if (/^```/.test(l)) { flush(); var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { flush(); var hid = ''; if (o && o.ids) { var base = slug(m[2]), k = base, c = 1; while (o._t.ids[k]) k = base + '-' + (++c); o._t.ids[k] = 1; hid = ' id="' + k + '"'; } out.push('<h' + m[1].length + hid + '>' + inl(m[2]) + '</h' + m[1].length + '>'); i++; continue; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { flush(); out.push('<hr>'); i++; continue; }
      if (/^>\s?/.test(l)) { flush(); var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + render(q.join('\n'), o) + '</blockquote>'); continue; }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        flush(); var ordered = /^\s*\d/.test(l), items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) { var t = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, ''), tm = /^\[([ xX])\]\s+(.*)$/.exec(t); items.push(tm ? '<li class="task"><input type="checkbox"' + (o && o.tasks ? ' data-task="' + (o._t.n++) + '"' : ' disabled') + (tm[1] !== ' ' ? ' checked' : '') + '> ' + inl(tm[2]) + '</li>' : '<li>' + inl(t) + '</li>'); }
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>')); continue;
      }
      if (/^\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        flush(); var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return inl(c.trim()); }); }, head = cells(l), rows = []; i += 2;
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<table><thead><tr>' + head.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'); continue;
      }
      if (/^\s*$/.test(l)) { flush(); i++; continue; }
      para.push(l); i++;
    }
    flush(); return out.join('\n');
  }
  function title(text) { var first = String(text).split('\n').filter(function (x) { return x.trim(); })[0] || 'Untitled'; return first.replace(/^#+\s*/, '').replace(/[*_`~]/g, '').trim().slice(0, 80) || 'Untitled'; }
  function tags(text) { var seen = {}, out = []; String(text).replace(/```[\s\S]*?```/g, '').replace(/(^|\s)#([\w\u0600-\u06FF\u0D00-\u0D7F-]+)/g, function (_, p, t) { t = t.toLowerCase(); if (!seen[t] && !/^\d+$/.test(t)) { seen[t] = 1; out.push(t); } }); return out; }
  function filename(text) { return (title(text).toLowerCase().replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-+|-+$/g, '') || 'note').slice(0, 60) + '.md'; }
  function search(notes, q, tag) { q = (q || '').toLowerCase().trim(); return notes.filter(function (n) { return (!tag || tags(n.text).indexOf(tag) >= 0) && (!q || n.text.toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated; }); }
  function slug(t) { return String(t).toLowerCase().replace(/[*_`~\[\]()]/g, '').replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-+|-+$/g, '') || 'section'; }
  /** headings outside code blocks: [{level, text, id}] with the same ids render(...,{ids:true}) gives */
  function outline(text) { var out = [], seen = {}, inCode = false; String(text).split('\n').forEach(function (l) { if (/^```/.test(l)) { inCode = !inCode; return; } var m; if (!inCode && (m = /^(#{1,6})\s+(.*)$/.exec(l))) { var base = slug(m[2]), k = base, c = 1; while (seen[k]) k = base + '-' + (++c); seen[k] = 1; out.push({ level: m[1].length, text: m[2].replace(/[*_`~]/g, ''), id: k }); } }); return out; }
  /** toggle the i-th task checkbox (code blocks skipped), returns new text */
  function toggleTask(text, idx) { var n = 0, inCode = false; return String(text).split('\n').map(function (l) { if (/^```/.test(l)) { inCode = !inCode; return l; } if (inCode) return l; var m = /^((?:>\s?)*\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\]\s)/.exec(l); if (m) { if (n++ === idx) return m[1] + (m[2] === ' ' ? 'x' : ' ') + m[3] + l.slice(m[0].length); } return l; }).join('\n'); }
  function taskCount(text) { var c = { done: 0, total: 0 }, inCode = false; String(text).split('\n').forEach(function (l) { if (/^```/.test(l)) { inCode = !inCode; return; } var m = !inCode && /^(?:>\s?)*\s*(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s/.exec(l); if (m) { c.total++; if (m[1] !== ' ') c.done++; } }); return c; }
  /** [[Note title]] links in a note */
  function links(text) { var out = []; String(text).replace(/\[\[([^\]|]{1,80})\]\]/g, function (_, t) { t = t.trim(); if (out.indexOf(t) < 0) out.push(t); }); return out; }
  function backlinks(notes, name) { name = String(name).toLowerCase(); return notes.filter(function (n) { return links(n.text).some(function (l) { return l.toLowerCase() === name; }); }); }
  function findByTitle(notes, name) { name = String(name).toLowerCase().trim(); return notes.filter(function (n) { return title(n.text).toLowerCase() === name; })[0] || null; }
  /** what to type on the next line when Enter is pressed at the end of a list line; {next} or {clear:true} for an empty item */
  function continueList(line) { var m = /^(\s*)((?:[-*+])|(\d+)([.)]))\s+(\[[ xX]\]\s+)?(.*)$/.exec(line); if (!m) { var q = /^(>\s?)+/.exec(line); return q ? (line.replace(/^(>\s?)+/, '').trim() ? { next: q[0] } : { clear: true }) : null; } if (!m[6].trim()) return { clear: true }; var bullet = m[3] ? (+m[3] + 1) + m[4] : m[2]; return { next: m[1] + bullet + ' ' + (m[5] ? '[ ] ' : '') }; }
  function stats(text) { var w = (String(text).match(/\S+/g) || []).length; return { words: w, chars: String(text).length, minutes: Math.max(1, Math.ceil(w / 200)) }; }
  /** a full HTML page for one note */
  function toHTML(text) { return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title(text)) + '</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:0 1rem;color:#1a2433}pre{background:#f3f5f8;padding:.8rem;border-radius:8px;overflow:auto}code{background:#f3f5f8;padding:.1rem .3rem;border-radius:4px}blockquote{border-left:4px solid #1E9FE6;margin:0;padding-left:1rem;color:#555}table{border-collapse:collapse}td,th{border:1px solid #ccd;padding:.3rem .6rem}.tag{color:#1E9FE6}</style></head><body>' + render(text, { ids: true }) + '</body></html>'; }
  var TEMPLATES = { meeting: '# Meeting: \n\n**Date:** {date}\n**People:** \n\n## Agenda\n\n- \n\n## Notes\n\n\n## Decisions\n\n- \n\n## Actions\n\n- [ ] \n\n#meeting', daily: '# {date}\n\n## Top 3 today\n\n- [ ] \n- [ ] \n- [ ] \n\n## Notes\n\n\n## Grateful for\n\n- \n\n#daily', todo: '# To do\n\n- [ ] \n- [ ] \n- [ ] \n\n#todo', recipe: '# Recipe: \n\n**Serves:** \n**Time:** \n\n## Ingredients\n\n- \n\n## Steps\n\n1. \n\n#recipe', idea: '# Idea: \n\n## The problem\n\n\n## The idea\n\n\n## Next step\n\n- [ ] \n\n#idea' };
  function fromTemplate(key, date) { return (TEMPLATES[key] || '# New note\n\n').replace(/\{date\}/g, date || ''); }
  return { slug: slug, outline: outline, toggleTask: toggleTask, taskCount: taskCount, links: links, backlinks: backlinks, findByTitle: findByTitle, continueList: continueList, stats: stats, toHTML: toHTML, TEMPLATES: TEMPLATES, fromTemplate: fromTemplate, render: render, inline: inline, esc: esc, title: title, tags: tags, filename: filename, search: search };
});
