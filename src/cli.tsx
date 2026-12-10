#!/usr/bin/env node
import React, { useEffect } from "react";
import { render } from "ink";
import meow from "meow";
import App from "@/App.tsx";
import { useTaskStore } from "@/store/taskStore.ts";

const cli = meow(
  `
  Usage
    $ mdtd [file]

  Options
    --lang  Language to use (e.g., 'en', 'zh')

  Arguments
    file    Path to the todo file (default: todo.md)
`,
  {
    importMeta: import.meta,
    flags: {
      lang: {
        type: "string",
        default: "en",
      },
    },
  }
);

function Main() {
  const { init } = useTaskStore();

  useEffect(() => {
    init(cli.flags.lang, cli.input[0] ?? "todo.md");
    process.stdout.write("\x1b[?1049h");

    const leaveAlternateScreen = () => process.stdout.write("\x1b[?1049l");
    process.on("exit", leaveAlternateScreen);
    return () => {
      process.off("exit", leaveAlternateScreen);
    };
  }, [init]);

  return <App />;
}

render(<Main />);
