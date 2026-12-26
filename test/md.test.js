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
