const test = require('node:test');
const assert = require('node:assert/strict');
const { collections, featured, getRelated, getUsage } = require('../site/lib/editorial');
const { entries } = require('../registry/catalog.json');

test('editorial selections use unique known canonical resources', () => {
  const ids = new Set(entries.map(e => e.id));
  assert.equal(new Set(collections.map(c => c.id)).size, collections.length);
  for (const collection of collections) {
    assert.equal(new Set(collection.ids).size, collection.ids.length);
    for (const id of collection.ids) assert.ok(ids.has(id), id);
    assert.ok(collection.reason.length > 30);
  }
  for (const entry of featured) assert.ok(ids.has(entry.id), entry.id);
});

test('related resources prioritize editorial context and exclude self', () => {
  const entry = entries.find(e => e.id === 'memory/project-memory');
  const related = getRelated(entries, entry);
  assert.equal(related.length, 3);
  assert.ok(related.every(e => e.id !== entry.id));
  assert.deepEqual(related.map(e => e.id), getRelated([...entries].reverse(), entry).map(e => e.id));
  assert.ok(related.every(e => collections.find(c => c.id === 'project-context').ids.includes(e.id)));
});

test('restricted usage routes users upstream without installation instructions', () => {
  for (const entry of entries.filter(e => !e.distributable)) {
    const usage = getUsage(entry);
    assert.equal(usage.destination, 'Upstream website');
    assert.ok(!/copy|dry-run/i.test(usage.action));
  }
});
