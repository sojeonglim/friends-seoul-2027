import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseScript, speakersOf } from '../parse.js';

test('대사와 콜론이 든 대사', () => {
  const [l] = parseScript('Monica: a woman at 3:00 A.M sobbing');
  assert.deepEqual(l, { type: 'line', speaker: 'Monica', speakers: ['Monica'], text: 'a woman at 3:00 A.M sobbing' });
});
test('공동 대사와 All', () => {
  assert.deepEqual(speakersOf('Ross and Rachel'), ['Ross', 'Rachel']);
  assert.deepEqual(speakersOf('All'), ['All']);
});
test('막, 장면, 지문, 메타, 빈 줄', () => {
  const items = parseScript('# Friends\n> 연출: 윤호걸\n## 1막\n\n[Scene: Barry\'s office]\n(Ross has entered.)');
  assert.deepEqual(items.map(i => i.type), ['title', 'meta', 'act', 'scene', 'direction']);
});
test('실제 script.txt 전체가 알려진 형식', () => {
  const items = parseScript(readFileSync(new URL('../script.txt', import.meta.url), 'utf8'));
  assert.equal(items.filter(i => i.type === 'unknown').length, 0);
  assert.equal(items.filter(i => i.type === 'act').length, 3);
});
