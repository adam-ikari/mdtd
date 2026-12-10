import React from "react";
import { Box, Text } from "ink";
import { Badge } from "@inkjs/ui";
import { t } from "@/services/i18n.ts";

type Props = {
  completed: number;
  total: number;
};

export default function Header({ completed, total }: Props) {
  return (
    <Box justifyContent="space-between">
      <Text color="magenta" bold>{t("appTitle")}</Text>
      <Badge color="gray">{`${completed}/${total}`}</Badge>
    </Box>
  );
}
