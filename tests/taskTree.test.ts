import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskTreeUtils } from '../src/services/taskTree.ts';
import type { TaskWithLevel } from '../src/services/taskTree.ts';

function tasks(...spec: Array<[string, number]>): TaskWithLevel[] {
  return spec.map(([label, level], index) => ({
    id: `t${index}`,
    label,
    completed: false,
    level,
  }));
}

function show(list: TaskWithLevel[]): string {
  return list.map(task => `${task.label}:${task.level}`).join(' ');
}

test('moving up skips the previous sibling subtree instead of entering it', () => {
  const before = tasks(['A', 0], ['a', 1], ['B', 0]);

  const result = TaskTreeUtils.moveTask(before, 2, 'up');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 A:0 a:1');
  assert.equal(result.selected, 0);
});

test('moving down a parent with children works when the next sibling has no children', () => {
  const before = tasks(['A', 0], ['a', 1], ['B', 0]);

  const result = TaskTreeUtils.moveTask(before, 0, 'down');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 A:0 a:1');
  assert.equal(result.selected, 1);
});

test('moving down keeps selection on the moved block', () => {
  const before = tasks(['A', 0], ['a', 1], ['B', 0], ['b', 1]);

  const result = TaskTreeUtils.moveTask(before, 0, 'down');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 b:1 A:0 a:1');
  assert.equal(result.selected, 2);
});

test('moving down skips the next sibling subtree', () => {
  const before = tasks(['A', 0], ['B', 0], ['b', 1]);

  const result = TaskTreeUtils.moveTask(before, 0, 'down');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 b:1 A:0');
  assert.equal(result.selected, 2);
});

test('moving up keeps a sibling subtree under its original parent', () => {
  const before = tasks(['A', 0], ['a', 1], ['aa', 2], ['B', 0]);

  const result = TaskTreeUtils.moveTask(before, 3, 'up');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 A:0 a:1 aa:2');
});

test('a whole block moves atomically', () => {
  const before = tasks(['A', 0], ['a', 1], ['aa', 2], ['B', 0]);

  const result = TaskTreeUtils.moveTask(before, 0, 'down');

  assert.ok(result);
  assert.equal(show(result.tasks), 'B:0 A:0 a:1 aa:2');
  assert.equal(result.selected, 1);
});

test('the first task cannot move up and the last cannot move down', () => {
  const list = tasks(['A', 0], ['B', 0]);

  assert.equal(TaskTreeUtils.moveTask(list, 0, 'up'), null);
  assert.equal(TaskTreeUtils.moveTask(list, 1, 'down'), null);
});

test('a first child cannot jump above its parent', () => {
  const list = tasks(['P', 0], ['A', 1]);

  assert.equal(TaskTreeUtils.moveTask(list, 1, 'up'), null);
});

test('siblings are matched at the same level, not by nearest index', () => {
  const list = tasks(['P', 0], ['A', 1], ['B', 1], ['C', 0], ['D', 1]);

  assert.equal(TaskTreeUtils.getPreviousSiblingIndex(list, 4), -1);
  assert.equal(TaskTreeUtils.getNextSiblingIndex(list, 1), 2);
  assert.equal(TaskTreeUtils.getTaskBlockEnd(list, 0), 2);
});

test('moving a block keeps every task id', () => {
  const before = tasks(['A', 0], ['a', 1], ['B', 0]);

  const result = TaskTreeUtils.moveTask(before, 2, 'up');

  assert.ok(result);
  assert.deepEqual(result.tasks.map(task => task.id), ['t2', 't0', 't1']);
});
