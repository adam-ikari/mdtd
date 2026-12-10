import React from "react";
import { Box, Text } from "ink";
import { TextInput } from "@inkjs/ui";
import { t } from "@/services/i18n.ts";

type Props = {
  mode: "add" | "edit";
  inputValue: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
};

export default function TaskComposer({ mode, inputValue, onChange, onSubmit }: Props) {
  return (
    <Box flexDirection="column">
      <Text color="green">
        {mode === "add"
          ? t("addTaskPrompt", { inputValue: "" })
          : t("editTaskPrompt", { inputValue: "" })}
      </Text>
      <TextInput
        key={mode}
        defaultValue={inputValue}
        onChange={onChange}
        onSubmit={onSubmit}
      />
    </Box>
  );
}
