import test from 'node:test';
import assert from 'node:assert/strict';
import { checkpoints } from '../src/checkpoint.js';

const key = 'vse-doma/port-1';
const last = { phase: 'homeward', lights: [true, true, true, true], cat: 4 };
const first = { phase: 'port', lights: [false, false, false, false] };
function store(initial) {
  const values = new Map(initial ? [[key, JSON.stringify(initial)]] : []);
  return () => ({
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  });
}

test('A legacy tab survives migration, closing the tab, and resuming in a new tab', () => {
  for (const local of [store(), store({ phase: 'broken' })]) {
    const tab = store(last);
    assert.equal(checkpoints(local, tab).restore().folk.cat, 4);
    assert.equal(tab().getItem(key), null);
    assert.equal(checkpoints(local, store()).restore().phase, 'homeward');
  }
});

test('A stale tab cannot replace a durable save or resurrect it after the ending', () => {
  const local = store(last),
    tab = store(first);
  const saves = checkpoints(local, tab);
  assert.equal(saves.restore().phase, 'homeward');
  assert.equal(tab().getItem(key), null);
  saves.update({ phase: 'win' });
  assert.equal(checkpoints(local, tab).available, false);
});

test('A full localStorage keeps a fallback in the tab until the next successful migration', () => {
  const local = store(),
    tab = store(last);
  const full = () => ({
    ...local(),
    setItem() {
      throw Error('quota exceeded');
    },
  });
  const saves = checkpoints(full, tab);
  assert.deepEqual(JSON.parse(tab().getItem(key)), last);
  local().setItem(key, JSON.stringify(first));
  saves.update(saves.restore());
  assert.equal(checkpoints(full, tab).restore().phase, 'homeward');
  assert.equal(checkpoints(local, tab).restore().phase, 'homeward');
  assert.equal(tab().getItem(key), null);
  assert.equal(checkpoints(local, store()).restore().folk.cat, 4);
});

test('Restart removes local and fallback saves, leaving other data intact', () => {
  const local = store(first),
    tab = store();
  const full = () => ({
    ...local(),
    setItem() {
      throw Error('quota exceeded');
    },
  });
  const saves = checkpoints(full, tab);
  saves.update(saves.restore());
  tab().setItem('other', 'keep');
  saves.clear();
  assert.equal(tab().getItem(key), null);
  assert.equal(local().getItem(key), null);
  assert.equal(tab().getItem('other'), 'keep');
  assert.equal(saves.restore(), null);
});

test('Corrupt yard milestones cannot strand the cabin in a non-string state', () => {
  for (const yard of [['corner'], {}, 'climb', 'lit', '__proto__']) {
    const saved = checkpoints(store({ ...first, yard }), store()).restore();
    assert.equal(saved.port.yard.stage, 'cargo');
  }
});
