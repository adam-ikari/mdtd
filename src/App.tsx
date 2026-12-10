import React from "react";
import { Text, Box, Newline, useInput, useApp, useStdout } from "ink";
import { Alert, Spinner, StatusMessage as InkStatusMessage } from "@inkjs/ui";
import { useTaskStore } from "@/store/taskStore.ts";
import { t } from "@/services/i18n.ts";
import Header from "@/components/Header.tsx";
import TaskList from "@/components/TaskList.tsx";
import TaskComposer from "@/components/TaskComposer.tsx";
import Controls from "@/components/Controls.tsx";

export default function App() {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const {
    mode,
    message,
    messageType,
    tasks,
    selected,
    inputValue,
    clearMessage,
    setMode,
    setInputValue,
    moveUp,
    moveDown,
    moveTaskUp,
    moveTaskDown,
    addTask,
    toggleTask,
    deleteTask,
    promoteTask,
    demoteTask,
    undo,
    redo,
  } = useTaskStore();

  const columns = stdout?.columns || 80;
  const rows = stdout?.rows || 24;
  const completedCount = tasks.filter(task => task.completed).length;
  const chromeRows = 12 + (mode === "add" || mode === "edit" ? 2 : 0) + (message ? 2 : 0);
  const maxVisible = Math.max(3, rows - chromeRows);

  useInput((input, key) => {
    if (message) clearMessage();

    if (mode === "error") {
      if (input === "q" || input === "Q") exit();
      return;
    }

    if (mode === "add" || mode === "edit") {
      // TextInput handles typing, Enter and Backspace; only Esc is ours.
      if (key.escape) {
        setInputValue("");
        setMode("list");
      }
      return;
    }

    if (mode === "list") {
      if (key.shift && (key.downArrow || input === "j" || input === "J")) {
        moveTaskDown();
      } else if (key.shift && (key.upArrow || input === "k" || input === "K")) {
        moveTaskUp();
      } else if (key.leftArrow || input === "h" || input === "H") {
        // 提升层级
        promoteTask();
      } else if (key.rightArrow || input === "l" || input === "L") {
        // 降低层级
        demoteTask();
      } else if (key.downArrow || input === "j" || input === "J") {
        moveDown();
      } else if (key.upArrow || input === "k" || input === "K") {
        moveUp();
      } else {
        switch (input) {
          case "q":
          case "Q":
            exit();
            return;
          case " ":
            toggleTask();
            break;
          case "d":
          case "D":
            deleteTask();
            break;
          case "a":
          case "A":
            setMode("add");
            break;
          case "e":
          case "E":
            if (tasks[selected]) {
              setInputValue(tasks[selected].label);
              setMode("edit");
            }
            break;
          case "u":
          case "U":
            undo();
            break;
          case "r":
          case "R":
            if (key.ctrl) redo();
            break;
        }
      }
    }
  });

  if (mode === "loading") {
    return (
      <Box flexDirection="column" width={columns} height={rows} padding={1}>
        <Text color="magenta" bold>{t("appTitle")}</Text>
        <Newline />
        <Spinner label={t("loadingTasks")} />
      </Box>
    );
  }

  if (mode === "error") {
    return (
      <Box flexDirection="column" width={columns} height={rows} padding={1}>
        <Alert variant="error" title={t("appTitle")}>
          {message}
        </Alert>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" width={columns} height={rows} padding={1}>
      <Header completed={completedCount} total={tasks.length} />

      <Newline />

      <Box flexDirection="column" flexGrow={1}>
        <TaskList
          tasks={tasks}
          selected={selected}
          maxVisible={maxVisible}
          columns={columns}
        />
      </Box>

      {(mode === "add" || mode === "edit") && (
        <Box marginTop={1}>
          <TaskComposer
            mode={mode}
            inputValue={inputValue}
            onChange={setInputValue}
            onSubmit={value => {
              setInputValue(value);
              addTask();
            }}
          />
        </Box>
      )}

      {message && (
        <Box marginTop={1}>
          <InkStatusMessage variant={messageType === "error" ? "error" : "success"}>
            {message}
          </InkStatusMessage>
        </Box>
      )}

      <Controls mode={mode} />
    </Box>
  );
}
