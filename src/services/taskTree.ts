import type { Task } from "./fileManager.ts";

export interface TaskWithLevel extends Task {
  /** In-memory identity for React keys and history. Never written to disk. */
  id: string;
}

let nextTaskId = 0;

export function createTaskId(): string {
  nextTaskId += 1;
  return `task-${nextTaskId}`;
}

export function assignTaskIds(tasks: Task[]): TaskWithLevel[] {
  return tasks.map(task => ({ ...task, id: createTaskId() }));
}

/**
 * 任务树操作工具类
 */
export class TaskTreeUtils {
  /**
   * 获取任务的所有子任务（包括嵌套的子任务）
   * @param tasks 任务列表
   * @param parentIndex 父任务索引
   * @returns 子任务索引数组
   */
  static getChildTaskIndices(tasks: TaskWithLevel[], parentIndex: number): number[] {
    const parentLevel = tasks[parentIndex].level;
    const childIndices: number[] = [];
    
    // 从父任务的下一个任务开始查找
    for (let i = parentIndex + 1; i < tasks.length; i++) {
      const currentLevel = tasks[i].level;
      
      // 如果当前任务的层级小于或等于父任务的层级，说明已超出子任务范围
      if (currentLevel <= parentLevel) {
        break;
      }
      
      // 否则，这是一个子任务或子任务的子任务
      childIndices.push(i);
    }
    
    return childIndices;
  }

  /**
   * 获取任务的直接子任务（不包括嵌套的子任务）
   * @param tasks 任务列表
   * @param parentIndex 父任务索引
   * @returns 直接子任务索引数组
   */
  static getDirectChildTaskIndices(tasks: TaskWithLevel[], parentIndex: number): number[] {
    const parentLevel = tasks[parentIndex].level;
    const childIndices: number[] = [];
    
    // 从父任务的下一个任务开始查找
    for (let i = parentIndex + 1; i < tasks.length; i++) {
      const currentLevel = tasks[i].level;
      
      // 如果当前任务的层级小于或等于父任务的层级，说明已超出子任务范围
      if (currentLevel <= parentLevel) {
        break;
      }
      
      // 如果当前任务的层级等于父任务的层级+1，这是直接子任务
      if (currentLevel === parentLevel + 1) {
        childIndices.push(i);
      }
    }
    
    return childIndices;
  }

  /**
   * 获取任务的父任务索引
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 父任务索引，如果没有则返回-1
   */
  static getParentTaskIndex(tasks: TaskWithLevel[], taskIndex: number): number {
    const currentLevel = tasks[taskIndex].level;
    
    // 从当前任务的前一个任务开始向上查找
    for (let i = taskIndex - 1; i >= 0; i--) {
      const taskLevel = tasks[i].level;
      
      // 找到第一个层级小于当前任务的任务，这就是父任务
      if (taskLevel < currentLevel) {
        return i;
      }
    }
    
    // 没有找到父任务
    return -1;
  }

  /**
   * 获取任务的根任务索引（同一层级链上的顶级任务）
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 根任务索引
   */
  static getRootTaskIndex(tasks: TaskWithLevel[], taskIndex: number): number {
    let currentIndex = taskIndex;
    let parentIndex = this.getParentTaskIndex(tasks, currentIndex);
    
    // 循环向上查找父任务，直到找到顶级任务
    while (parentIndex !== -1) {
      currentIndex = parentIndex;
      parentIndex = this.getParentTaskIndex(tasks, currentIndex);
    }
    
    return currentIndex;
  }

  /**
   * 调整任务及其所有子任务的层级
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @param newLevel 新层级
   * @returns 调整后的任务列表
   */
  static adjustTaskLevel(tasks: TaskWithLevel[], taskIndex: number, newLevel: number): TaskWithLevel[] {
    const originalLevel = tasks[taskIndex].level;
    const levelDiff = newLevel - originalLevel;
    
    // 创建新的任务列表
    const newTasks = [...tasks];
    
    // 调整选中任务的层级
    newTasks[taskIndex] = {
      ...newTasks[taskIndex],
      level: newLevel
    };
    
    // 获取所有子任务并调整它们的层级
    const childIndices = this.getChildTaskIndices(tasks, taskIndex);
    childIndices.forEach(childIndex => {
      newTasks[childIndex] = {
        ...newTasks[childIndex],
        level: newTasks[childIndex].level + levelDiff
      };
    });
    
    return newTasks;
  }

  /**
   * 获取任务块的结束索引（包含所有嵌套子任务）
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 该任务及其所有子任务的最后一个索引
   */
  static getTaskBlockEnd(tasks: TaskWithLevel[], taskIndex: number): number {
    const level = tasks[taskIndex].level;
    let end = taskIndex;
    while (end + 1 < tasks.length && tasks[end + 1].level > level) {
      end++;
    }
    return end;
  }

  /**
   * 获取前一个同级任务索引
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 前一个同级任务索引，没有则返回-1
   */
  static getPreviousSiblingIndex(tasks: TaskWithLevel[], taskIndex: number): number {
    const level = tasks[taskIndex].level;
    for (let i = taskIndex - 1; i >= 0; i--) {
      if (tasks[i].level < level) {
        return -1;
      }
      if (tasks[i].level === level) {
        return i;
      }
    }
    return -1;
  }

  /**
   * 获取后一个同级任务索引
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 后一个同级任务索引，没有则返回-1
   */
  static getNextSiblingIndex(tasks: TaskWithLevel[], taskIndex: number): number {
    const level = tasks[taskIndex].level;
    for (let i = taskIndex + 1; i < tasks.length; i++) {
      if (tasks[i].level < level) {
        return -1;
      }
      if (tasks[i].level === level) {
        return i;
      }
    }
    return -1;
  }

  /**
   * 移动任务块到新位置
   * @param tasks 任务列表
   * @param taskIndex 要移动的任务索引
   * @param targetIndex 目标位置索引（在移除任务块之后的列表中计算）
   * @returns 移动后的任务列表
   */
  static moveTaskWithChildren(tasks: TaskWithLevel[], taskIndex: number, targetIndex: number): TaskWithLevel[] {
    const blockEnd = this.getTaskBlockEnd(tasks, taskIndex);
    const block = tasks.slice(taskIndex, blockEnd + 1);
    const remainingTasks = [...tasks.slice(0, taskIndex), ...tasks.slice(blockEnd + 1)];
    const adjustedTargetIndex = Math.max(0, Math.min(targetIndex, remainingTasks.length));

    return [
      ...remainingTasks.slice(0, adjustedTargetIndex),
      ...block,
      ...remainingTasks.slice(adjustedTargetIndex)
    ];
  }

  /**
   * 在同级任务之间上移或下移任务块
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @param direction 方向：'up'为上移，'down'为下移
   * @returns 移动后的任务列表与新选中索引，无法移动时返回 null
   */
  static moveTask(
    tasks: TaskWithLevel[],
    taskIndex: number,
    direction: 'up' | 'down'
  ): { tasks: TaskWithLevel[]; selected: number } | null {
    if (direction === 'up') {
      const previousSibling = this.getPreviousSiblingIndex(tasks, taskIndex);
      if (previousSibling === -1) {
        return null;
      }
      return {
        tasks: this.moveTaskWithChildren(tasks, taskIndex, previousSibling),
        selected: previousSibling
      };
    }

    const nextSibling = this.getNextSiblingIndex(tasks, taskIndex);
    if (nextSibling === -1) {
      return null;
    }

    const blockLength = this.getTaskBlockEnd(tasks, taskIndex) - taskIndex + 1;
    const targetIndex = this.getTaskBlockEnd(tasks, nextSibling) + 1 - blockLength;
    return {
      tasks: this.moveTaskWithChildren(tasks, taskIndex, targetIndex),
      selected: targetIndex
    };
  }

  /**
   * 删除任务及其所有子任务
   * @param tasks 任务列表
   * @param taskIndex 要删除的任务索引
   * @returns 删除后的任务列表
   */
  static deleteTaskWithChildren(tasks: TaskWithLevel[], taskIndex: number): TaskWithLevel[] {
    // 获取要删除的任务及其子任务
    const childIndices = this.getChildTaskIndices(tasks, taskIndex);
    const indicesToDelete = [taskIndex, ...childIndices];
    
    // 过滤掉要删除的任务
    const newTasks = tasks.filter((_, index) => !indicesToDelete.includes(index));
    
    return newTasks;
  }

  /**
   * 修复非法层级：首个任务为 0，最多比上一个任务深一级。
   * 未变化的任务保持原对象引用，方便 React 只重渲染受影响的行。
   * @param tasks 任务列表
   * @returns 修复后的任务列表；全部合法时返回原数组
   */
  static normalizeLevels(tasks: TaskWithLevel[]): TaskWithLevel[] {
    let changed = false;
    let previousLevel = -1;

    const normalized = tasks.map(task => {
      const level = previousLevel === -1 ? 0 : Math.max(0, Math.min(task.level, previousLevel + 1));
      previousLevel = level;

      if (level === task.level) {
        return task;
      }

      changed = true;
      return { ...task, level };
    });

    return changed ? normalized : tasks;
  }

  /**
   * 在指定任务块之后插入一个同级任务。
   * @param tasks 任务列表
   * @param taskIndex 当前任务索引；无效时追加到末尾
   * @param newTask 新任务
   * @returns 插入后的任务列表与新任务索引
   */
  static insertSiblingAfter(
    tasks: TaskWithLevel[],
    taskIndex: number,
    newTask: TaskWithLevel
  ): { tasks: TaskWithLevel[]; selected: number } {
    if (taskIndex < 0 || !tasks[taskIndex]) {
      return { tasks: [...tasks, newTask], selected: tasks.length };
    }

    const insertAt = this.getTaskBlockEnd(tasks, taskIndex) + 1;
    return {
      tasks: [...tasks.slice(0, insertAt), newTask, ...tasks.slice(insertAt)],
      selected: insertAt
    };
  }

  /**
   * 自底向上重算有子任务的任务完成状态。
   * 未变化的任务保持原对象引用，方便 React 只重渲染受影响的行。
   * @param tasks 任务列表
   * @returns 修复后的任务列表；全部合法时返回原数组
   */
  static recomputeCompleted(tasks: TaskWithLevel[]): TaskWithLevel[] {
    let changed = false;
    const result = [...tasks];

    // Children always come after their parent, so reverse order normalizes
    // every subtree before its parent is evaluated.
    for (let i = result.length - 1; i >= 0; i--) {
      const directChildIndices = this.getDirectChildTaskIndices(result, i);
      if (directChildIndices.length === 0) continue;

      const completed = directChildIndices.every(index => result[index].completed);
      if (completed !== result[i].completed) {
        result[i] = { ...result[i], completed };
        changed = true;
      }
    }

    return changed ? result : tasks;
  }

  /**
   * 切换任务完成状态并处理父子关系
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 更新后的任务列表
   */
  static toggleTaskWithParentChildSync(tasks: TaskWithLevel[], taskIndex: number): TaskWithLevel[] {
    const task = tasks[taskIndex];
    const newCompletedStatus = !task.completed;
    
    // 创建新的任务列表
    let newTasks = [...tasks];
    
    // 更新选中任务的状态
    newTasks[taskIndex] = {
      ...newTasks[taskIndex],
      completed: newCompletedStatus
    };
    
    // 获取所有子任务
    const childIndices = this.getChildTaskIndices(tasks, taskIndex);
    
    // 如果任务被标记为完成，则将所有子任务也标记为完成
    if (newCompletedStatus) {
      childIndices.forEach(childIndex => {
        newTasks[childIndex] = {
          ...newTasks[childIndex],
          completed: true
        };
      });
    } else {
      // 如果任务被标记为未完成，则将所有子任务也标记为未完成
      childIndices.forEach(childIndex => {
        newTasks[childIndex] = {
          ...newTasks[childIndex],
          completed: false
        };
      });
    }
    
    // 重算完成状态：先规整层级，再自底向上同步父子状态
    newTasks = this.recomputeCompleted(newTasks);
    
    return newTasks;
  }

  /**
   * 检查是否可以提升任务层级
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 是否可以提升
   */
  static canPromoteTask(tasks: TaskWithLevel[], taskIndex: number): boolean {
    const parentIndex = this.getParentTaskIndex(tasks, taskIndex);
    return parentIndex !== -1;
  }

  /**
   * 检查是否可以降低任务层级
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @returns 是否可以降低
   */
  static canDemoteTask(tasks: TaskWithLevel[], taskIndex: number): boolean {
    // 第一个任务不能降低层级
    if (taskIndex === 0) {
      return false;
    }
    
    // 只要不是第一个任务，总是可以降低层级
    // 因为可以成为前一个任务的子任务
    return true;
  }

  /**
   * 计算任务的新层级
   * @param tasks 任务列表
   * @param taskIndex 任务索引
   * @param direction 方向：'up'为提升，'down'为降低
   * @returns 新层级
   */
  static calculateNewTaskLevel(tasks: TaskWithLevel[], taskIndex: number, direction: 'up' | 'down'): number {
    const currentLevel = tasks[taskIndex].level;
    
    if (direction === 'up') {
      // 提升层级：找到父任务的层级
      const parentIndex = this.getParentTaskIndex(tasks, taskIndex);
      return parentIndex !== -1 ? tasks[parentIndex].level : currentLevel;
    } else {
      // 降低层级：成为前一个任务的子任务
      if (taskIndex === 0) {
        return currentLevel; // 第一个任务不能降低层级
      }
      
      const prevTaskLevel = tasks[taskIndex - 1].level;
      
      // 降级时，新层级应该是前一个任务的层级+1
      // 但要确保不会超过当前层级+1（避免层级跳跃过大）
      const targetLevel = prevTaskLevel + 1;
      
      // 如果目标层级大于当前层级+1，则只降低一级
      if (targetLevel > currentLevel + 1) {
        return currentLevel + 1;
      }
      
      return targetLevel;
    }
  }
}