export type DiffPart = { type: 'same' | 'add' | 'del'; line: string };

function greedyDiff(source: string[], target: string[]): DiffPart[] {
  const parts: DiffPart[] = [];
  let index = 0;
  for (const line of source) {
    const found = target.indexOf(line, index);
    if (found === -1) {
      parts.push({ type: 'del', line });
      continue;
    }
    for (let cursor = index; cursor < found; cursor += 1) parts.push({ type: 'add', line: target[cursor] });
    parts.push({ type: 'same', line });
    index = found + 1;
  }
  for (; index < target.length; index += 1) parts.push({ type: 'add', line: target[index] });
  return parts;
}

export function diffLines(before: string, after: string): DiffPart[] {
  const source = before.replace(/\r\n/g, '\n').split('\n');
  const target = after.replace(/\r\n/g, '\n').split('\n');
  const height = source.length;
  const width = target.length;
  if (height * width > 800_000) return greedyDiff(source, target);

  const scores: number[][] = Array.from({ length: height + 1 }, () => new Array<number>(width + 1).fill(0));
  for (let row = height - 1; row >= 0; row -= 1) {
    for (let column = width - 1; column >= 0; column -= 1) {
      scores[row][column] =
        source[row] === target[column]
          ? scores[row + 1][column + 1] + 1
          : Math.max(scores[row + 1][column], scores[row][column + 1]);
    }
  }

  const parts: DiffPart[] = [];
  let row = 0;
  let column = 0;
  while (row < height && column < width) {
    if (source[row] === target[column]) {
      parts.push({ type: 'same', line: source[row] });
      row += 1;
      column += 1;
    } else if (scores[row + 1][column] >= scores[row][column + 1]) {
      parts.push({ type: 'del', line: source[row] });
      row += 1;
    } else {
      parts.push({ type: 'add', line: target[column] });
      column += 1;
    }
  }
  while (row < height) parts.push({ type: 'del', line: source[row++] });
  while (column < width) parts.push({ type: 'add', line: target[column++] });
  return parts;
}
