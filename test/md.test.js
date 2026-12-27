const test = require('node:test');
const assert = require('node:assert/strict');
const MD = require('../md.js');
test('basics', () => {
  assert.equal(MD.render('# Hi **there**'), '<h1>Hi <strong>there</strong></h1>');
  assert.equal(MD.render('a *b* `c<d`'), '<p>a <em>b</em> <code>c&lt;d</code></p>');
  assert.equal(MD.render('- [x] done\n- [ ] todo'), '<ul><li class="task"><input type="checkbox" disabled checked> done</li><li class="task"><input type="checkbox" disabled> todo</li></ul>');
  assert.equal(MD.render('1. one\n2. two'), '<ol><li>one</li><li>two</li></ol>');
  assert.equal(MD.render('```\n<b>x</b>\n```'), '<pre><code>&lt;b&gt;x&lt;/b&gt;</code></pre>');
  assert.equal(MD.render('> quote'), '<blockquote><p>quote</p></blockquote>');
  assert.match(MD.render('| a | b |\n|---|---|\n| 1 | 2 |'), /<table><thead><tr><th>a<\/th><th>b<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody><\/table>/);
});
test('is safe', () => {
  const out = MD.render('<script>alert(1)</script> [x](javascript:alert(1)) <img src=x onerror=alert(1)> ![a](javascript:x)');
  assert.ok(!/<script|<img src=x|href="javascript/i.test(out), out);
  assert.match(MD.render('[ok](https://example.com/?a=1&b=2)'), /href="https:\/\/example.com\/\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">ok</);
  assert.ok(!/onerror/.test(MD.render('[x](https://a.com/"onerror="x)')) || !/" onerror/.test(MD.render('[x](https://a.com/"onerror="x)')));
});
test('note helpers', () => {
  const t = '## Shopping list\nmilk #home #errands\n```\n#notatag\n```\n#Home #2024';
  assert.equal(MD.title(t), 'Shopping list'); assert.deepEqual(MD.tags(t), ['home', 'errands']); assert.equal(MD.filename(t), 'shopping-list.md');
  const notes = [{ text: 'a #x', updated: 1 }, { text: 'b #x', updated: 2 }, { text: 'c', updated: 3, pinned: true }];
  assert.deepEqual(MD.search(notes, '', '').map(n => n.text), ['c', 'b #x', 'a #x']);
  assert.deepEqual(MD.search(notes, '', 'x').map(n => n.text), ['b #x', 'a #x']); assert.deepEqual(MD.search(notes, 'A', '').map(n => n.text), ['a #x']);
});
test('interactive tasks, ids, wiki links', () => {
  const t = '# Plan\n- [ ] one\n```\n- [ ] not a task\n```\n> - [x] two\n## Plan';
  const h = MD.render(t, { tasks: true, ids: true, wiki: true }); assert.match(h, /<h1 id="plan">/); assert.match(h, /<h2 id="plan-2">/); assert.match(h, /data-task="0"/); assert.match(h, /data-task="1" checked/);
  assert.deepEqual(MD.outline(t).map(x => x.id), ['plan', 'plan-2']);
  assert.equal(MD.toggleTask(t, 1).split('\n')[5], '> - [ ] two'); assert.equal(MD.toggleTask(t, 0).split('\n')[1], '- [x] one');
  assert.deepEqual(MD.taskCount(t), { done: 1, total: 2 });
  assert.match(MD.render('see [[Shopping list]]', { wiki: true }), /<a href="#" class="wl" data-note="Shopping list">Shopping list<\/a>/);
  assert.equal(MD.render('[[x]]'), '<p>[[x]]</p>');
  const notes = [{ text: '# A\nsee [[B]]' }, { text: '# B\nhi' }, { text: '# C [[b]]' }];
  assert.deepEqual(MD.backlinks(notes, 'B').length, 2); assert.equal(MD.findByTitle(notes, 'b').text, '# B\nhi');
  assert.ok(!/<script/i.test(MD.render('[[<script>x</script>]]', { wiki: true })));
});
test('list continuation, stats, html, templates', () => {
  assert.deepEqual(MD.continueList('- milk'), { next: '- ' }); assert.deepEqual(MD.continueList('  3. three'), { next: '  4. ' });
  assert.deepEqual(MD.continueList('- [x] done'), { next: '- [ ] ' }); assert.deepEqual(MD.continueList('- '), { clear: true }); assert.equal(MD.continueList('plain'), null);
  assert.deepEqual(MD.continueList('> quoted'), { next: '> ' });
  assert.equal(MD.stats('a b c').minutes, 1); assert.match(MD.toHTML('# T\nx'), /<title>T<\/title>.*<h1 id="t">T<\/h1>/s);
  assert.match(MD.fromTemplate('daily', '2026-12-27'), /^# 2026-12-27/);
});
