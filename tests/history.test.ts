import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyHistory, record, redo, undo } from '../src/services/history.ts';

test('record keeps the latest snapshots and drops the redo branch', () => {
  let history = emptyHistory<number>();
  history = record(history, 1, 2);
  history = record(history, 2, 2);
  history = record(history, 3, 2);

  assert.deepEqual(history.past, [2, 3]);
  assert.deepEqual(history.future, []);

  const undone = undo(history, 4);
  assert.ok(undone);
  assert.equal(undone.restored, 3);

  history = record(undone.history, 4, 2);
  assert.deepEqual(history.past, [2, 4]);
  assert.deepEqual(history.future, []);
});

test('undo and redo walk the stack in order', () => {
  let history = emptyHistory<number>();
  history = record(history, 1);
  history = record(history, 2);
  let current = 3;

  const first = undo(history, current);
  assert.ok(first);
  assert.equal(first.restored, 2);
  history = first.history;
  current = first.restored;

  const second = undo(history, current);
  assert.ok(second);
  assert.equal(second.restored, 1);
  history = second.history;
  current = second.restored;

  const firstRedo = redo(history, current);
  assert.ok(firstRedo);
  assert.equal(firstRedo.restored, 2);
  history = firstRedo.history;
  current = firstRedo.restored;

  const secondRedo = redo(history, current);
  assert.ok(secondRedo);
  assert.equal(secondRedo.restored, 3);
  assert.deepEqual(secondRedo.history.future, []);
});

test('undo and redo return null when the stack is empty', () => {
  const history = emptyHistory<number>();

  assert.equal(undo(history, 1), null);
  assert.equal(redo(history, 1), null);
});
