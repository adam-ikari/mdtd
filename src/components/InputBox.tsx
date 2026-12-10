import React, { useState, useEffect } from "react";
import { Text, Box } from "ink";
import stringWidth from "string-width";

type Props = {
  inputValue: string;
  width?: number;
};

export default function InputBox({ inputValue, width }: Props) {
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // The cursor always sits at the end of the input, so it occupies one cell.
  const cursorWidth = 1;
  const padding = Math.max(0, (width ?? 20) - stringWidth(inputValue) - cursorWidth);

  return (
    <Box borderStyle="single" paddingX={1} borderColor="green">
      <Text color="white" backgroundColor="black">
        {inputValue}
        {showCursor ? "▌" : " "}
        {" ".repeat(padding)}
      </Text>
    </Box>
  );
}
