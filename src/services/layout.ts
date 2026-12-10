import stringWidth from "string-width";

export interface Viewport {
  start: number;
  end: number;
  hiddenAbove: number;
  hiddenBelow: number;
}

/**
 * Chooses the slice of a list that keeps `selected` visible.
 */
export function calculateViewport(total: number, selected: number, maxVisible: number): Viewport {
  if (total <= 0) {
    return { start: 0, end: 0, hiddenAbove: 0, hiddenBelow: 0 };
  }

  const size = Math.max(1, Math.min(maxVisible, total));
  if (size >= total) {
    return { start: 0, end: total, hiddenAbove: 0, hiddenBelow: 0 };
  }

  const clampedSelected = Math.max(0, Math.min(selected, total - 1));
  const start = Math.max(0, Math.min(clampedSelected - Math.floor(size / 2), total - size));
  const end = start + size;

  return { start, end, hiddenAbove: start, hiddenBelow: total - end };
}

/**
 * Shortens text to fit a terminal column budget, counting CJK and emoji
 * with their real display width.
 */
export function truncateToWidth(text: string, maxWidth: number): string {
  if (maxWidth <= 0) return "";
  if (stringWidth(text) <= maxWidth) return text;
  if (maxWidth === 1) return "…";

  let result = "";
  let width = 0;
  for (const char of text) {
    const charWidth = stringWidth(char);
    if (width + charWidth > maxWidth - 1) break;
    result += char;
    width += charWidth;
  }
  return result + "…";
}
