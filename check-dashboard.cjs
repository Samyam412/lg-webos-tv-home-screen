const assert = require('node:assert/strict');
const fs = require('node:fs');
const next = require('./clean-dashboard/app.js');
assert.equal(next(0, 37, 6, 6), 0, 'Left stays on first dock item');
assert.equal(next(7, 39, 8, 8), 7, 'Right stays on final dock item');
assert.equal(next(1, 40, 6, 3), 4, 'Down reaches next casting-menu row');
assert.equal(next(4, 38, 6, 3), 1, 'Up returns to same column');
assert.equal(next(7, 9, 8, 8), 0, 'Tab wraps within visible controls');
assert.equal(next(0, 9, 8, 8, true), 7, 'Shift-Tab wraps backwards');
assert.equal(next(1, 40, 8, 4), 5, 'Narrow dock Down reaches next row');
const info = JSON.parse(fs.readFileSync('clean-dashboard/appinfo.json', 'utf8'));
assert.equal(info.id, 'tv.local.cleandashboard');
assert.equal(info.supportGIP, true);
assert.ok(fs.existsSync('clean-dashboard/' + info.largeIcon), 'Input registration requires a real large icon');
for (const match of fs.readFileSync('clean-dashboard/index.html', 'utf8').matchAll(/(?:src|href)="([^"#:]+)"/g)) {
  if (!match[1].startsWith('https:')) assert.ok(fs.existsSync('clean-dashboard/' + match[1].split('?')[0]), 'Missing packaged asset: ' + match[1]);
}
console.log('PASS: remote focus navigation and required package assets.');
