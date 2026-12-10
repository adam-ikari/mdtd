import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateViewport, truncateToWidth } from '../src/services/layout.ts';

test('viewport keeps the selection visible at every position', () => {
  const total = 20;
  const size = 5;

  for (let selected = 0; selected < total; selected++) {
    const viewport = calculateViewport(total, selected, size);
    assert.ok(viewport.start <= selected && selected < viewport.end);
    assert.equal(viewport.end - viewport.start, size);
    assert.equal(viewport.hiddenAbove, viewport.start);
    assert.equal(viewport.hiddenBelow, total - viewport.end);
  }
});

test('viewport clamps at both edges and shows everything when it fits', () => {
  assert.deepEqual(calculateViewport(20, 0, 5), {
    start: 0,
    end: 5,
    hiddenAbove: 0,
    hiddenBelow: 15,
  });
  assert.deepEqual(calculateViewport(20, 19, 5), {
    start: 15,
    end: 20,
    hiddenAbove: 15,
    hiddenBelow: 0,
  });
  assert.deepEqual(calculateViewport(3, 1, 5), {
    start: 0,
    end: 3,
    hiddenAbove: 0,
    hiddenBelow: 0,
  });
  assert.deepEqual(calculateViewport(0, 0, 5), {
    start: 0,
    end: 0,
    hiddenAbove: 0,
    hiddenBelow: 0,
  });
});

test('truncateToWidth respects the column budget and CJK width', () => {
  assert.equal(truncateToWidth('hello', 10), 'hello');
  assert.equal(truncateToWidth('hello', 5), 'hello');
  assert.equal(truncateToWidth('hello', 4), 'hel…');
  assert.equal(truncateToWidth('你好世界', 4), '你…');
  assert.equal(truncateToWidth('hello', 1), '…');
  assert.equal(truncateToWidth('hello', 0), '');
});
