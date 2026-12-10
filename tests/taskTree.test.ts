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

test('normalizeLevels repairs jumps and keeps untouched objects', () => {
  const list = tasks(['A', 0], ['B', 3], ['C', 1], ['D', -1]);

  const normalized = TaskTreeUtils.normalizeLevels(list);

  assert.deepEqual(normalized.map(task => task.level), [0, 1, 1, 0]);
  assert.equal(normalized[0], list[0]);
  assert.notEqual(normalized[1], list[1]);
  assert.equal(normalized[2], list[2]);
  assert.notEqual(normalized[3], list[3]);
});

test('normalizeLevels returns the same array when everything is valid', () => {
  const list = tasks(['A', 0], ['a', 1], ['B', 0]);

  assert.equal(TaskTreeUtils.normalizeLevels(list), list);
});

test('a new sibling is inserted after the selected subtree at the same level', () => {
  const list = tasks(['A', 0], ['a', 1], ['B', 0]);
  const newTask = { id: 'new', label: 'N', completed: false, level: 0 };

  const result = TaskTreeUtils.insertSiblingAfter(list, 0, newTask);

  assert.deepEqual(result.tasks.map(task => task.label), ['A', 'a', 'N', 'B']);
  assert.equal(result.selected, 2);
});

test('recomputeCompleted fills parents bottom-up and keeps untouched tasks', () => {
  const list: TaskWithLevel[] = [
    { id: 'A', label: 'A', completed: false, level: 0 },
    { id: 'a', label: 'a', completed: true, level: 1 },
    { id: 'b', label: 'b', completed: true, level: 1 },
    { id: 'B', label: 'B', completed: false, level: 0 },
  ];

  const result = TaskTreeUtils.recomputeCompleted(list);

  assert.deepEqual(result.map(task => task.completed), [true, true, true, false]);
  assert.notEqual(result[0], list[0]);
  assert.equal(result[1], list[1]);
  assert.equal(result[3], list[3]);
});

test('recomputeCompleted unchecks a parent when one child is incomplete', () => {
  const list: TaskWithLevel[] = [
    { id: 'A', label: 'A', completed: true, level: 0 },
    { id: 'a', label: 'a', completed: true, level: 1 },
    { id: 'b', label: 'b', completed: false, level: 1 },
  ];

  const result = TaskTreeUtils.recomputeCompleted(list);

  assert.equal(result[0].completed, false);
});

test('recomputeCompleted returns the same array when everything is consistent', () => {
  const list: TaskWithLevel[] = [
    { id: 'A', label: 'A', completed: true, level: 0 },
    { id: 'a', label: 'a', completed: true, level: 1 },
  ];

  assert.equal(TaskTreeUtils.recomputeCompleted(list), list);
});

test('demoting a completed leaf re-checks the new parent branch', () => {
  const list: TaskWithLevel[] = [
    { id: 'P', label: 'P', completed: false, level: 0 },
    { id: 'X', label: 'X', completed: true, level: 0 },
  ];

  const demoted = TaskTreeUtils.adjustTaskLevel(list, 1, 1);
  const result = TaskTreeUtils.recomputeCompleted(demoted);

  assert.deepEqual(
    result.map(task => [task.label, task.level, task.completed]),
    [
      ['P', 0, true],
      ['X', 1, true],
    ],
  );
});

test('moving a leaf down leaves the branch consistent', () => {
  const list = TaskTreeUtils.recomputeCompleted([
    { id: 'P', label: 'P', completed: false, level: 0 },
    { id: 'A', label: 'A', completed: true, level: 1 },
    { id: 'B', label: 'B', completed: true, level: 1 },
    { id: 'b', label: 'b', completed: true, level: 2 },
  ]);

  const result = TaskTreeUtils.moveTask(list, 1, 'down');

  assert.ok(result);
  assert.deepEqual(result.tasks.map(task => task.label), ['P', 'B', 'b', 'A']);
  assert.equal(result.selected, 3);
  assert.equal(TaskTreeUtils.recomputeCompleted(result.tasks), result.tasks);
});
