import React from "react";
import { Box, Text } from "ink";
import stringWidth from "string-width";
import type { TaskWithLevel } from "@/services/taskTree.ts";
import { truncateToWidth } from "@/services/layout.ts";

type Props = {
  task: TaskWithLevel;
  selected: boolean;
  columns: number;
};

function TaskRow({ task, selected, columns }: Props) {
  const indent = task.level * 2;
  const marker = selected ? "❯ " : "  ";
  const checkbox = `[${task.completed ? "✓" : " "}] `;
  const labelWidth = Math.max(
    8,
    columns - 2 - indent - stringWidth(marker) - stringWidth(checkbox),
  );

  return (
    <Box marginLeft={indent}>
      <Text
        color={selected ? "black" : task.completed ? "gray" : "white"}
        backgroundColor={selected ? "cyan" : undefined}
        bold={selected}
      >
        {marker}
        <Text color={selected ? "black" : task.completed ? "green" : "yellow"}>
          {checkbox}
        </Text>
        <Text strikethrough={task.completed}>{truncateToWidth(task.label, labelWidth)}</Text>
      </Text>
    </Box>
  );
}

export default React.memo(TaskRow);
