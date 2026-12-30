import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
const pureBlock = source.match(/\/\* @pure:start \*\/([\s\S]*?)\/\* @pure:end \*\//);
assert.ok(pureBlock, 'client.js must keep the @pure:start/@pure:end marker block');

const PURE_RETURN = [
  'STORAGE_KEY', 'LEGACY_COLLAPSED_KEY', 'POSITION_KEY', 'SIZE_KEY', 'FILTER_KEY',
  'SEEN_KEY', 'LEGACY_SEEN_KEY', 'SEEN_MAX_SESSIONS', 'SEEN_MAX_FILES', 'DELIVERABLE_KINDS',
  'deliverableKind', 'kindCountsOf', 'visibleFilesOf', 'readHiddenKinds', 'writeHiddenKinds',
  'normalizeSeenEntry', 'readSeenMap', 'writeSeenMap', 'isFileUnread', 'unreadCountOf',
  'markFilesSeen', 'collectDeliverables', 'readCollapsed', 'writeCollapsed',
  'readPosition', 'writePosition', 'readSize', 'writeSize', 'sessionFileAddress',
];

function makeWindow(initial = {}) {
  const store = new Map();
  for (const [key, value] of Object.entries(initial)) store.set(key, String(value));
  const localStorage = {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, String(value)); },
    removeItem(key) { store.delete(key); },
    clear() { store.clear(); },
  };
  return { localStorage };
}

function loadHelpers(initial = {}) {
  const win = makeWindow(initial);
  const factory = new Function(
    'window',
    `${pureBlock[1]}\nreturn { ${PURE_RETURN.join(', ')} };`,
  );
  return { win, ...factory(win) };
}

function timelineOf(turns) {
  const map = new Map();
  const order = [];
  for (const [turnNumber, produced = [], presented = []] of turns) {
    order.push(turnNumber);
    map.set(turnNumber, {
      data: new Map([['deliverables', {
        produced: produced.map((filePath) => ({ path: filePath })),
        presented: presented.map((filePath) => ({ path: filePath })),
      }]]),
    });
  }
  return { turnOrder: order, turns: map };
}

let checks = 0;
function ok(value, message) {
  assert.ok(value, message);
  checks += 1;
}
function eq(actual, expected, message) {
  assert.deepEqual(actual, expected, message);
  checks += 1;
}

const h = loadHelpers();

// Type classification and filtering
eq(h.deliverableKind('REPORT.DOCX'), 'word');
eq(h.deliverableKind('slides.key'), 'other');
eq(h.deliverableKind('notes.md'), 'markdown');
eq(h.deliverableKind('model.slx'), 'matlab');
eq(h.deliverableKind('data.json'), 'data');
eq(h.deliverableKind('README'), 'other');
ok(h.DELIVERABLE_KINDS.some((kind) => kind.id === 'image'), 'image kind exists');

const filesA = h.collectDeliverables(timelineOf([
  [1, ['C:\\work\\report.docx'], []],
  [2, ['D:\\out\\chart.png'], ['D:\\out\\notes.md']],
]));
eq(filesA.map((file) => file.name), ['notes.md', 'chart.png', 'report.docx']);
eq(filesA.find((file) => file.name === 'report.docx').revision, '1');
eq(filesA.find((file) => file.name === 'notes.md').revision, '2');
eq(h.kindCountsOf(filesA), { markdown: 1, word: 1, image: 1 });
eq(h.visibleFilesOf(filesA, new Set(['image'])).map((file) => file.name), ['notes.md', 'report.docx']);
eq(h.visibleFilesOf(filesA, new Set(['image', 'markdown', 'word'])).length, 0);

// Type filter persistence validates ids and survives bad JSON
const filterState = loadHelpers({ 'session-output-display:type-filter-v1': 'not-json' });
eq([...filterState.readHiddenKinds()], []);
filterState.win.localStorage.setItem(filterState.FILTER_KEY, JSON.stringify(['image', 'bogus', 3]));
eq([...filterState.readHiddenKinds()], ['image']);
filterState.writeHiddenKinds(new Set(['pdf', 'nope']));
eq(filterState.win.localStorage.getItem(filterState.FILTER_KEY), JSON.stringify(['pdf']));
filterState.writeHiddenKinds(new Set());
eq(filterState.win.localStorage.getItem(filterState.FILTER_KEY), null);

// Same path is deduplicated across turns, while revision moves forward
const repro = h.collectDeliverables(timelineOf([
  [1, ['D:\\out\\report.docx'], []],
  [2, ['D:\\out\\report.docx'], []],
]));
eq(repro.length, 1);
eq(repro[0].path, 'D:\\out\\report.docx');
eq(repro[0].revision, '2');

// Case-insensitive path dedupe uses the latest path spelling
const mixedCase = h.collectDeliverables(timelineOf([
  [1, ['C:\\Work\\Report.DOCX'], []],
  [2, ['c:\\work\\report.docx'], []],
]));
eq(mixedCase.length, 1);
eq(mixedCase[0].key, 'c:\\work\\report.docx');
eq(mixedCase[0].revision, '2');

// Unread state: fresh session is unread, expand marks it seen, no-op preserves reference
let seenMap = {};
eq(h.unreadCountOf(filesA, undefined), 3);
seenMap = h.markFilesSeen(seenMap, 'session-a', filesA, 1000);
eq(Object.keys(seenMap), ['session-a']);
eq(h.unreadCountOf(filesA, seenMap['session-a']), 0);
ok(h.markFilesSeen(seenMap, 'session-a', filesA, 2000) === seenMap, 'unchanged files keep the map reference');

// Same path re-produced in a later turn becomes unread again; another path stays read
const filesB = h.collectDeliverables(timelineOf([
  [1, ['C:\\work\\report.docx'], []],
  [2, ['D:\\out\\chart.png'], ['D:\\out\\notes.md']],
  [3, ['D:\\out\\report.docx'], []],
]));
eq(h.unreadCountOf(filesB, seenMap['session-a']), 1);
const seenB = h.markFilesSeen(seenMap, 'session-a', filesB, 3000);
eq(seenB['session-a'].marks['d:\\out\\report.docx'], '3');
eq(seenB['session-a'].at, 3000);
eq(h.unreadCountOf(filesB, seenB['session-a']), 0);

// Legacy v1 shape: path membership only, normalized safely, migrated on next write
const legacyEntry = h.normalizeSeenEntry({ keys: ['a.docx', 'a.docx', 5], at: '123' });
eq(legacyEntry, { keys: ['a.docx'], at: 123 });
eq(h.isFileUnread({ key: 'a.docx', revision: '9' }, legacyEntry), false);
eq(h.isFileUnread({ key: 'b.docx', revision: '9' }, legacyEntry), true);
const seenFromLegacy = h.markFilesSeen({ s: legacyEntry }, 's', h.collectDeliverables(timelineOf([[1, ['a.docx'], []]])), 500);
eq(seenFromLegacy.s.marks, { 'a.docx': '1' });

// localStorage v2 read, v1 fallback and migration removal
const seenState = loadHelpers({
  [h.LEGACY_SEEN_KEY]: JSON.stringify({ s1: { keys: ['a'], at: 5 } }),
});
eq(seenState.readSeenMap(), { s1: { keys: ['a'], at: 5 } });
seenState.writeSeenMap({ s2: { marks: { b: '2' }, at: 7 } });
eq(JSON.parse(seenState.win.localStorage.getItem(seenState.SEEN_KEY)), { s2: { marks: { b: '2' }, at: 7 } });
eq(seenState.win.localStorage.getItem(seenState.LEGACY_SEEN_KEY), null);
eq(seenState.readSeenMap(), { s2: { marks: { b: '2' }, at: 7 } });

// Corrupt or hostile storage data never throws
for (const bad of ['{oops', '[]', 'null', '"text"', '{"s":{"marks":"bad"}}']) {
  const badState = loadHelpers({ [h.SEEN_KEY]: bad, [h.FILTER_KEY]: bad });
  eq(badState.readSeenMap(), {});
  eq([...badState.readHiddenKinds()], []);
}
eq(loadHelpers().readCollapsed(), true);

// Caps: 200 newest files per session and 64 newest sessions
const bigFiles = Array.from({ length: 250 }, (_, index) => ({ key: `f${index}`, revision: '1' }));
const capped = h.markFilesSeen({}, 'big', bigFiles, 1);
eq(Object.keys(capped.big.marks).length, h.SEEN_MAX_FILES);
ok('f199' in capped.big.marks, 'keeps newest 200 files');
ok(!('f200' in capped.big.marks), 'drops older files beyond cap');
const manySessions = {};
for (let index = 0; index < 70; index += 1) manySessions[`s${index}`] = { marks: { a: '1' }, at: index };
const trimmed = h.markFilesSeen(manySessions, 'new', [{ key: 'x', revision: '1' }], 100);
eq(Object.keys(trimmed).length, h.SEEN_MAX_SESSIONS);
ok(!('s0' in trimmed) && !('s6' in trimmed), 'drops oldest sessions');
ok('s7' in trimmed && 'new' in trimmed, 'keeps newest sessions');
const directSeen = {};
for (let index = 0; index < 70; index += 1) directSeen[`d${index}`] = { marks: {}, at: index };
const directWindow = loadHelpers({ [h.SEEN_KEY]: JSON.stringify(directSeen) });
eq(Object.keys(directWindow.readSeenMap()).length, 64);
ok('d69' in directWindow.readSeenMap() && !('d0' in directWindow.readSeenMap()), 'read trims to newest sessions');

// Collapsed/layout preferences: default collapsed, new key wins, legacy fallback works
const prefs = loadHelpers();
eq(prefs.readCollapsed(), true);
prefs.writeCollapsed(false);
eq(prefs.readCollapsed(), false);
eq(prefs.win.localStorage.getItem(prefs.STORAGE_KEY), '0');
const legacyPrefs = loadHelpers({
  [h.LEGACY_COLLAPSED_KEY]: '0',
  [h.POSITION_KEY]: JSON.stringify({ x: 12, y: 34 }),
});
eq(legacyPrefs.readCollapsed(), false);
eq(legacyPrefs.readPosition(), { x: 12, y: 34 });
legacyPrefs.writeCollapsed(true);
eq(legacyPrefs.readCollapsed(), true);

// File session address keeps the same resource shape as before
eq(
  h.sessionFileAddress('session-1', 'D:\\out dir\\report 1.docx'),
  'dsh-resource://file/session/session-1/D:/out%20dir/report%201.docx',
);

console.log(`CLIENT CHECK PASSED: ${checks} assertions`);
