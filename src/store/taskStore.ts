import { create } from "zustand";
import { readTasks, writeTasks } from "@/services/fileManager.ts";
import { TaskTreeUtils, TaskWithLevel } from "@/services/taskTree.ts";
import { loadTranslations as i18nLoad, t } from "@/services/i18n.ts";

type Mode = "list" | "add" | "edit" | "error" | "loading";
type MessageType = "info" | "error";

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
}

type SetState = (partial: Partial<TaskState>) => void;

// Serialize writes so a slow earlier save can never overwrite a newer one.
let writeQueue: Promise<void> = Promise.resolve();

function persist(set: SetState, get: () => TaskState, tasks: TaskWithLevel[]): void {
  const filePath = get().filePath;
  writeQueue = writeQueue
    .catch(() => {})
    .then(() => writeTasks(tasks, filePath))
    .catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : String(error);
      set({ message: t("messageSaveFailed", { error: detail }), messageType: "error" });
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

  // --- ACTIONS ---

  /**
   * Initializes the application by loading translations and tasks.
   */
  init: async (lang: string, filePath = "todo.md") => {
    try {
      await i18nLoad(lang);
      const tasks = await readTasks(filePath);
      set({ lang, tasks, mode: "list", filePath });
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

  moveTaskUp: () => {
    const { tasks, selected } = get();
    if (!tasks[selected]) return;

    const result = TaskTreeUtils.moveTask(tasks, selected, "up");
    if (!result) {
      set({ message: t("messageCannotMove"), messageType: "info" });
      return;
    }

    set({ tasks: result.tasks, selected: result.selected });
    persist(set, get, result.tasks);
  },

  moveTaskDown: () => {
    const { tasks, selected } = get();
    if (!tasks[selected]) return;

    const result = TaskTreeUtils.moveTask(tasks, selected, "down");
    if (!result) {
      set({ message: t("messageCannotMove"), messageType: "info" });
      return;
    }

    set({ tasks: result.tasks, selected: result.selected });
    persist(set, get, result.tasks);
  },

  addTask: () => {
    const { inputValue, tasks, mode, selected } = get();
    if (!inputValue) {
      set({ inputValue: "", mode: "list" });
      return;
    }

    const isEdit = mode === "edit";
    const newTasks = isEdit
      ? tasks.map((task, i) => (i === selected ? { ...task, label: inputValue } : task))
      : [...tasks, { label: inputValue, completed: false, level: 0 }];

    set({
      tasks: newTasks,
      inputValue: "",
      mode: "list",
      message: t(isEdit ? "messageEdited" : "messageAdded", { task: inputValue }),
      messageType: "info",
    });
    persist(set, get, newTasks);
  },

  toggleTask: () => {
    const { tasks, selected } = get();
    if (!tasks[selected]) return;

    const newTasks = TaskTreeUtils.toggleTaskWithParentChildSync(tasks, selected);
    set({
      tasks: newTasks,
      message: t("messageToggled", { task: newTasks[selected].label }),
      messageType: "info",
    });
    persist(set, get, newTasks);
  },

  deleteTask: () => {
    const { tasks, selected } = get();
    if (!tasks[selected]) return;

    const taskToDelete = tasks[selected];
    const newTasks = TaskTreeUtils.deleteTaskWithChildren(tasks, selected);
    const newSelected =
      selected >= newTasks.length && newTasks.length > 0 ? newTasks.length - 1 : selected;

    set({
      tasks: newTasks,
      selected: newSelected,
      message: t("messageDeleted", { task: taskToDelete.label }),
      messageType: "info",
    });
    persist(set, get, newTasks);
  },

  promoteTask: () => {
    const { tasks, selected } = get();
    if (!tasks[selected] || !TaskTreeUtils.canPromoteTask(tasks, selected)) {
      set({ message: t("messageCannotPromote"), messageType: "info" });
      return;
    }

    const newLevel = TaskTreeUtils.calculateNewTaskLevel(tasks, selected, "up");
    const newTasks = TaskTreeUtils.adjustTaskLevel(tasks, selected, newLevel);

    set({ tasks: newTasks, message: t("messageTaskPromoted"), messageType: "info" });
    persist(set, get, newTasks);
  },

  demoteTask: () => {
    const { tasks, selected } = get();
    if (!tasks[selected] || !TaskTreeUtils.canDemoteTask(tasks, selected)) {
      set({ message: t("messageCannotDemote"), messageType: "info" });
      return;
    }

    const newLevel = TaskTreeUtils.calculateNewTaskLevel(tasks, selected, "down");
    const newTasks = TaskTreeUtils.adjustTaskLevel(tasks, selected, newLevel);

    set({ tasks: newTasks, message: t("messageTaskDemoted"), messageType: "info" });
    persist(set, get, newTasks);
  },
}));
