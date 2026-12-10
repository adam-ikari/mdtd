import fs from 'node:fs/promises';
import path from 'node:path';

export interface Task {
  label: string;
  completed: boolean;
  level: number;
}

const TASK_LINE = /^(\s*)- \[([ xX])\] ?(.*)$/;

function normalizeNewlines(content: string): string {
  return content.replace(/\r\n?/g, '\n');
}

function splitFrontMatter(content: string): { meta: string | null; body: string } {
  if (!content.startsWith('---\n')) {
    return { meta: null, body: content };
  }
  const endOfMeta = content.indexOf('\n---\n', 4);
  if (endOfMeta === -1) {
    return { meta: null, body: content };
  }
  return { meta: content.slice(4, endOfMeta), body: content.slice(endOfMeta + 5) };
}

/**
 * Parses the content of the todo file into a list of tasks.
 * @param content The string content of the file.
 * @returns An array of Task objects.
 */
function parseTasks(content: string): Task[] {
  const { body } = splitFrontMatter(normalizeNewlines(content));
  const tasks: Task[] = [];

  for (const line of body.split('\n')) {
    const match = line.match(TASK_LINE);
    if (!match) continue;

    const indent = match[1].replace(/\t/g, '  ').length;
    const rawLevel = Math.floor(indent / 2);
    const previousLevel = tasks.length > 0 ? tasks[tasks.length - 1].level : -1;
    // A task can be at most one level deeper than the task above it. This
    // repairs indentation jumps (and indented first lines) from hand-edited files.
    const level = tasks.length === 0 ? 0 : Math.min(rawLevel, previousLevel + 1);

    tasks.push({
      label: match[3].trim(),
      completed: match[2].toLowerCase() === 'x',
      level,
    });
  }

  return tasks;
}

/**
 * Formats a single task into its markdown line.
 */
function formatTask(task: Task): string {
  return `${'  '.repeat(task.level)}- [${task.completed ? 'x' : ' '}] ${task.label}`;
}

/**
 * Replaces the task block in the document while keeping the text before the
 * first task and after the last task. Non-task lines interleaved between tasks
 * are not preserved, since reordering tasks makes their position ambiguous.
 */
function mergeTasksIntoBody(body: string, tasks: Task[]): string {
  const lines = body.split('\n');
  const taskIndices = lines
    .map((line, index) => (TASK_LINE.test(line) ? index : -1))
    .filter(index => index >= 0);

  const prefix = taskIndices.length > 0 ? lines.slice(0, taskIndices[0]) : lines;
  const suffix = taskIndices.length > 0 ? lines.slice(taskIndices[taskIndices.length - 1] + 1) : [];

  const middle: string[] = [];
  if (tasks.length > 0) {
    if (prefix.length > 0 && prefix[prefix.length - 1].trim() !== '') {
      middle.push('');
    }
    middle.push(...tasks.map(formatTask));
    if (suffix.length > 0 && suffix[0].trim() !== '') {
      middle.push('');
    }
  }

  const output = [...prefix, ...middle, ...suffix];
  while (output.length > 0 && output[output.length - 1] === '') {
    output.pop();
  }
  return output.join('\n') + '\n';
}

/**
 * Updates the front matter, preserving unknown fields and refreshing
 * `modified` even when an older file only had `created`.
 */
function updateMeta(existingMeta: string | null, now: string, birthtime: Date): string {
  if (existingMeta === null) {
    return `created: ${birthtime.toISOString()}\nmodified: ${now}`;
  }

  let hasCreated = false;
  let hasModified = false;
  const lines = existingMeta.split('\n').map(line => {
    if (/^created:/.test(line)) {
      hasCreated = true;
      return line;
    }
    if (/^modified:/.test(line)) {
      hasModified = true;
      return `modified: ${now}`;
    }
    return line;
  });

  if (!hasModified) lines.push(`modified: ${now}`);
  if (!hasCreated) lines.unshift(`created: ${birthtime.toISOString()}`);
  return lines.join('\n');
}

let temporaryFileCounter = 0;

/**
 * Writes through a temporary file and renames, so a crash cannot leave a
 * half-written todo file behind.
 */
async function atomicWrite(fullPath: string, content: string): Promise<void> {
  let mode: number | undefined;
  try {
    mode = (await fs.stat(fullPath)).mode;
  } catch {
    // New file: keep the default mode.
  }

  const temporaryPath = path.join(
    path.dirname(fullPath),
    `.${path.basename(fullPath)}.${process.pid}.${temporaryFileCounter++}.tmp`,
  );

  try {
    await fs.writeFile(temporaryPath, content, 'utf-8');
    if (mode !== undefined) {
      await fs.chmod(temporaryPath, mode);
    }
    await fs.rename(temporaryPath, fullPath);
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

/**
 * Reads tasks from the specified file.
 * If the file doesn't exist, it returns an empty array.
 * @param filePath Path to the todo file (default: 'todo.md')
 * @returns A promise that resolves to an array of Task objects.
 */
export async function readTasks(filePath = 'todo.md'): Promise<Task[]> {
  try {
    const fullPath = path.resolve(process.cwd(), filePath);
    const content = await fs.readFile(fullPath, 'utf-8');
    return parseTasks(content);
  } catch (error: any) {
    // If the file doesn't exist, return an empty list.
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * Writes tasks to the specified file.
 * @param tasks An array of Task objects.
 * @param filePath Path to the todo file (default: 'todo.md')
 * @returns A promise that resolves when the file has been written.
 */
export async function writeTasks(tasks: Task[], filePath = 'todo.md'): Promise<void> {
  const fullPath = path.resolve(process.cwd(), filePath);
  const now = new Date().toISOString();

  let existingContent: string | null = null;
  let birthtime = new Date(now);

  try {
    const stats = await fs.stat(fullPath);
    birthtime = stats.birthtime;
    existingContent = normalizeNewlines(await fs.readFile(fullPath, 'utf-8'));
  } catch (error: any) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  const frontMatter = existingContent === null ? { meta: null, body: '# TODO\n' } : splitFrontMatter(existingContent);
  const meta = updateMeta(frontMatter.meta, now, birthtime);
  const body = mergeTasksIntoBody(frontMatter.body, tasks);

  await atomicWrite(fullPath, `---\n${meta}\n---\n\n${body}`);
}
