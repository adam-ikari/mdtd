import React from "react";
import { Box, Text } from "ink";
import { t } from "@/services/i18n.ts";

type Props = {
  mode: "list" | "add" | "edit";
};

export default function Controls({ mode }: Props) {
  return (
    <Box marginTop={1} borderStyle="round" borderColor="gray" paddingX={1}>
      <Text color="gray">
        {mode === "list" ? t("controlsList") : t("controlsAdd")}
      </Text>
    </Box>
  );
}
