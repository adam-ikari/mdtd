import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readTasks, writeTasks } from '../src/services/fileManager.ts';

async function temporaryTodoPath(): Promise<{ dir: string; file: string }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mdtd-test-'));
  return { dir, file: path.join(dir, 'todo.md') };
}

test('readTasks accepts CRLF, [X], tabs and repairs indentation jumps', async () => {
  const { dir, file } = await temporaryTodoPath();
  const content = [
    '---',
    'created: 2025-01-01T00:00:00.000Z',
    'modified: 2025-01-02T00:00:00.000Z',
    '---',
    '',
    '# Notes',
    '- [ ] first',
    '\t- [X] tab child',
    '      - [ ] jumped',
    '- [ ]',
    '',
  ].join('\r\n');
  await fs.writeFile(file, content);

  const parsed = await readTasks(file);

  assert.deepEqual(
    parsed.map(task => [task.label, task.completed, task.level]),
    [
      ['first', false, 0],
      ['tab child', true, 1],
      ['jumped', false, 2],
      ['', false, 0],
    ],
  );

  await fs.rm(dir, { recursive: true, force: true });
});

test('writeTasks keeps front matter fields and surrounding notes', async () => {
  const { dir, file } = await temporaryTodoPath();
  await fs.writeFile(
    file,
    [
      '---',
      'created: 2020-01-01T00:00:00.000Z',
      'modified: 2020-01-01T00:00:00.000Z',
      'tags: [a, b]',
      '---',
      '',
      '# My list',
      '',
      '- [ ] old',
      '',
      'footer note',
      '',
    ].join('\n'),
  );

  await writeTasks(
    [
      { label: 'new', completed: true, level: 0 },
      { label: 'child', completed: false, level: 1 },
    ],
    file,
  );

  const content = await fs.readFile(file, 'utf-8');
  assert.match(content, /^---\n/);
  assert.match(content, /created: 2020-01-01T00:00:00.000Z/);
  assert.match(content, /tags: \[a, b\]/);
  assert.doesNotMatch(content, /modified: 2020-01-01T00:00:00.000Z/);
  assert.match(content, /# My list/);
  assert.match(content, /- \[x\] new\n  - \[ \] child/);
  assert.match(content, /footer note/);

  const parsed = await readTasks(file);
  assert.deepEqual(
    parsed.map(task => [task.label, task.completed, task.level]),
    [
      ['new', true, 0],
      ['child', false, 1],
    ],
  );

  await fs.rm(dir, { recursive: true, force: true });
});

test('writeTasks creates a new file and leaves no temporary file behind', async () => {
  const { dir, file } = await temporaryTodoPath();

  await writeTasks([{ label: 'first', completed: false, level: 0 }], file);

  const content = await fs.readFile(file, 'utf-8');
  assert.match(content, /^---\ncreated: .+\nmodified: .+\n---\n\n# TODO\n\n- \[ \] first\n$/);
  assert.deepEqual(await fs.readdir(dir), ['todo.md']);

  await fs.rm(dir, { recursive: true, force: true });
});

test('writeTasks keeps notes when every task is removed', async () => {
  const { dir, file } = await temporaryTodoPath();
  await fs.writeFile(file, '# Notes\n\n- [ ] one\n\nend\n');

  await writeTasks([], file);

  const content = await fs.readFile(file, 'utf-8');
  assert.match(content, /# Notes/);
  assert.match(content, /end/);
  assert.doesNotMatch(content, /- \[/);

  await fs.rm(dir, { recursive: true, force: true });
});
