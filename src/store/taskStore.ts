import { create } from "zustand";
import { readTasks, writeTasks } from "@/services/fileManager.ts";
import {
  TaskTreeUtils,
  TaskWithLevel,
  assignTaskIds,
  createTaskId,
} from "@/services/taskTree.ts";
import { loadTranslations as i18nLoad, t } from "@/services/i18n.ts";
import { record, redo as redoHistory, undo as undoHistory } from "@/services/history.ts";

type Mode = "list" | "add" | "edit" | "error" | "loading";
type MessageType = "info" | "error";

interface TaskSnapshot {
  tasks: TaskWithLevel[];
  selected: number;
}

interface TaskState {
  // State
  tasks: TaskWithLevel[];
  selected: number;
  mode: Mode;
  inputValue: string;
  message: string | null;
  messageType: MessageType;
  lang: string;
  filePath: string;
  past: TaskSnapshot[];
  future: TaskSnapshot[];

  // Actions
  init: (lang: string, filePath?: string) => Promise<void>;
  setMode: (mode: Mode) => void;
  setInputValue: (value: string) => void;
  clearMessage: () => void;
  moveUp: () => void;
  moveDown: () => void;
  moveTaskUp: () => void;
  moveTaskDown: () => void;
  addTask: () => void;
  toggleTask: () => void;
  deleteTask: () => void;
  promoteTask: () => void;
  demoteTask: () => void;
  undo: () => void;
  redo: () => void;
}

type SetState = (partial: Partial<TaskState>) => void;

interface ChangeResult {
  kind: "change";
  tasks: TaskWithLevel[];
  selected?: number;
  message?: string;
  ui?: Partial<TaskState>;
}

interface MessageResult {
  kind: "message";
  message: string;
}

interface UiResult {
  kind: "ui";
  ui: Partial<TaskState>;
}

type MutationResult = ChangeResult | MessageResult | UiResult;

// Mutations run one at a time: each one writes to disk before the next starts,
// so a failed write can be rolled back without a later write resurrecting it.
let mutationQueue: Promise<void> = Promise.resolve();

function enqueue(operation: () => Promise<void>): void {
  mutationQueue = mutationQueue.then(operation, operation);
}

function errorMessage(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error);
  return t("messageSaveFailed", { error: detail });
}

function runMutation(
  set: SetState,
  get: () => TaskState,
  compute: (state: TaskState) => MutationResult | null,
): void {
  enqueue(async () => {
    const state = get();
    const result = compute(state);
    if (!result) return;

    if (result.kind === "message") {
      set({ message: result.message, messageType: "info" });
      return;
    }

    if (result.kind === "ui") {
      set(result.ui);
      return;
    }

    const snapshot: TaskSnapshot = { tasks: state.tasks, selected: state.selected };
    const history = record({ past: state.past, future: state.future }, snapshot);
    // Every tree change is checked here: levels are repaired and parent
    // completion is recomputed while untouched tasks keep their object
    // identity, so memoized rows only re-render where the tree changed.
    const tasks = TaskTreeUtils.recomputeCompleted(TaskTreeUtils.normalizeLevels(result.tasks));

    set({
      ...result.ui,
      tasks,
      selected: result.selected ?? state.selected,
      past: history.past,
      future: history.future,
      message: result.message ?? null,
      messageType: "info",
    });

    try {
      await writeTasks(tasks, state.filePath);
    } catch (error) {
      set({
        tasks: snapshot.tasks,
        selected: snapshot.selected,
        past: state.past,
        future: state.future,
        message: errorMessage(error),
        messageType: "error",
      });
    }
  });
}

export const useTaskStore = create<TaskState>((set, get) => ({
  // --- INITIAL STATE ---
  tasks: [],
  selected: 0,
  mode: "loading",
  inputValue: "",
  message: null,
  messageType: "info",
  lang: "en",
  filePath: "todo.md",
  past: [],
  future: [],

  // --- ACTIONS ---

  /**
   * Initializes the application by loading translations and tasks.
   */
  init: async (lang: string, filePath = "todo.md") => {
    try {
      await i18nLoad(lang);
      const tasks = TaskTreeUtils.recomputeCompleted(assignTaskIds(await readTasks(filePath)));
      set({ lang, tasks, mode: "list", filePath, past: [], future: [] });
    } catch (err: any) {
      set({ mode: "error", message: err.message });
    }
  },

  setMode: (mode: Mode) => set({ mode }),

  setInputValue: (value: string) => set({ inputValue: value }),

  clearMessage: () => set({ message: null }),

  moveUp: () => {
    const { tasks, selected } = get();
    if (tasks.length === 0) return;
    const newSelected = selected > 0 ? selected - 1 : tasks.length - 1;
    set({ selected: newSelected });
  },

  moveDown: () => {
    const { tasks, selected } = get();
    if (tasks.length === 0) return;
    const newSelected = selected < tasks.length - 1 ? selected + 1 : 0;
    set({ selected: newSelected });
  },

  moveTaskUp: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected]) return null;
      const result = TaskTreeUtils.moveTask(state.tasks, state.selected, "up");
      if (!result) return { kind: "message", message: t("messageCannotMove") };
      return { kind: "change", tasks: result.tasks, selected: result.selected };
    }),

  moveTaskDown: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected]) return null;
      const result = TaskTreeUtils.moveTask(state.tasks, state.selected, "down");
      if (!result) return { kind: "message", message: t("messageCannotMove") };
      return { kind: "change", tasks: result.tasks, selected: result.selected };
    }),

  addTask: () =>
    runMutation(set, get, state => {
      if (!state.inputValue) {
        return { kind: "ui", ui: { inputValue: "", mode: "list" } };
      }

      if (state.mode === "edit") {
        const tasks = state.tasks.map((task, i) =>
          i === state.selected ? { ...task, label: state.inputValue } : task,
        );
        return {
          kind: "change",
          tasks,
          message: t("messageEdited", { task: state.inputValue }),
          ui: { inputValue: "", mode: "list" },
        };
      }

      const selectedTask = state.tasks[state.selected];
      const newTask: TaskWithLevel = {
        id: createTaskId(),
        label: state.inputValue,
        completed: false,
        level: selectedTask?.level ?? 0,
      };
      const inserted = TaskTreeUtils.insertSiblingAfter(state.tasks, state.selected, newTask);

      return {
        kind: "change",
        tasks: inserted.tasks,
        selected: inserted.selected,
        message: t("messageAdded", { task: state.inputValue }),
        ui: { inputValue: "", mode: "list" },
      };
    }),

  toggleTask: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected]) return null;
      const tasks = TaskTreeUtils.toggleTaskWithParentChildSync(state.tasks, state.selected);
      return {
        kind: "change",
        tasks,
        message: t("messageToggled", { task: tasks[state.selected].label }),
      };
    }),

  deleteTask: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected]) return null;
      const taskToDelete = state.tasks[state.selected];
      const tasks = TaskTreeUtils.deleteTaskWithChildren(state.tasks, state.selected);
      const selected =
        state.selected >= tasks.length && tasks.length > 0 ? tasks.length - 1 : state.selected;

      return {
        kind: "change",
        tasks,
        selected,
        message: t("messageDeleted", { task: taskToDelete.label }),
      };
    }),

  promoteTask: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected] || !TaskTreeUtils.canPromoteTask(state.tasks, state.selected)) {
        return { kind: "message", message: t("messageCannotPromote") };
      }

      const newLevel = TaskTreeUtils.calculateNewTaskLevel(state.tasks, state.selected, "up");
      const tasks = TaskTreeUtils.adjustTaskLevel(state.tasks, state.selected, newLevel);
      return { kind: "change", tasks, message: t("messageTaskPromoted") };
    }),

  demoteTask: () =>
    runMutation(set, get, state => {
      if (!state.tasks[state.selected] || !TaskTreeUtils.canDemoteTask(state.tasks, state.selected)) {
        return { kind: "message", message: t("messageCannotDemote") };
      }

      const newLevel = TaskTreeUtils.calculateNewTaskLevel(state.tasks, state.selected, "down");
      const tasks = TaskTreeUtils.adjustTaskLevel(state.tasks, state.selected, newLevel);
      return { kind: "change", tasks, message: t("messageTaskDemoted") };
    }),

  undo: () => {
    enqueue(async () => {
      const state = get();
      const current: TaskSnapshot = { tasks: state.tasks, selected: state.selected };
      const result = undoHistory({ past: state.past, future: state.future }, current);
      if (!result) {
        set({ message: t("messageNothingToUndo"), messageType: "info" });
        return;
      }

      set({
        tasks: result.restored.tasks,
        selected: result.restored.selected,
        past: result.history.past,
        future: result.history.future,
      });

      try {
        await writeTasks(result.restored.tasks, state.filePath);
        set({ message: t("messageUndone"), messageType: "info" });
      } catch (error) {
        set({
          tasks: state.tasks,
          selected: state.selected,
          past: state.past,
          future: state.future,
          message: errorMessage(error),
          messageType: "error",
        });
      }
    });
  },

  redo: () => {
    enqueue(async () => {
      const state = get();
      const current: TaskSnapshot = { tasks: state.tasks, selected: state.selected };
      const result = redoHistory({ past: state.past, future: state.future }, current);
      if (!result) {
        set({ message: t("messageNothingToRedo"), messageType: "info" });
        return;
      }

      set({
        tasks: result.restored.tasks,
        selected: result.restored.selected,
        past: result.history.past,
        future: result.history.future,
      });

      try {
        await writeTasks(result.restored.tasks, state.filePath);
        set({ message: t("messageRedone"), messageType: "info" });
      } catch (error) {
        set({
          tasks: state.tasks,
          selected: state.selected,
          past: state.past,
          future: state.future,
          message: errorMessage(error),
          messageType: "error",
        });
      }
    });
  },
}));
