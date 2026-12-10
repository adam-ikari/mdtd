import React from "react";
import { Text } from "ink";
import { t } from "@/services/i18n.ts";
import type { TaskWithLevel } from "@/services/taskTree.ts";
import { calculateViewport } from "@/services/layout.ts";
import TaskRow from "@/components/TaskRow.tsx";

type Props = {
  tasks: TaskWithLevel[];
  selected: number;
  maxVisible: number;
  columns: number;
};

export default function TaskList({ tasks, selected, maxVisible, columns }: Props) {
  if (tasks.length === 0) {
    return <Text color="gray" italic>{t("noTasks")}</Text>;
  }

  const viewport = calculateViewport(tasks.length, selected, maxVisible);

  return (
    <>
      {viewport.hiddenAbove > 0 && (
        <Text color="gray">  ↑ {viewport.hiddenAbove} more</Text>
      )}

      {tasks.slice(viewport.start, viewport.end).map((task, offset) => {
        const index = viewport.start + offset;
        return (
          <TaskRow
            key={task.id}
            task={task}
            selected={selected === index}
            columns={columns}
          />
        );
      })}

      {viewport.hiddenBelow > 0 && (
        <Text color="gray">  ↓ {viewport.hiddenBelow} more</Text>
      )}
    </>
  );
}
