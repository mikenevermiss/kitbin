export type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

export function splitWords(text: string) {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

export function toTitleCase(text: string) {
  return text.replace(/[A-Za-z0-9]+(?:'[A-Za-z0-9]+)?/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

export function toSentenceCase(text: string) {
  return text.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (match) => match.toUpperCase());
}

export function toCamel(text: string) {
  return splitWords(text)
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function toPascal(text: string) {
  return splitWords(text)
    .map((word) => {
      const lower = word.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function toSnake(text: string) {
  return splitWords(text)
    .map((word) => word.toLowerCase())
    .join('_');
}

export function toKebab(text: string) {
  return splitWords(text)
    .map((word) => word.toLowerCase())
    .join('-');
}

export function toConstant(text: string) {
  return splitWords(text)
    .map((word) => word.toUpperCase())
    .join('_');
}

export function convertCase(text: string, mode: CaseMode) {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return toTitleCase(text);
    case 'sentence':
      return toSentenceCase(text);
    case 'camel':
      return toCamel(text);
    case 'pascal':
      return toPascal(text);
    case 'snake':
      return toSnake(text);
    case 'kebab':
      return toKebab(text);
    case 'constant':
      return toConstant(text);
    default:
      return text;
  }
}

export function countText(text: string) {
  const characters = [...text].length;
  const charactersNoSpaces = [...text.replace(/\s/g, '')].length;
  const lines = text.length ? text.replace(/\r\n/g, '\n').split('\n').length : 0;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.trim() ? (text.match(/[^.!?]+[.!?]+/g) || [text.trim()]).length : 0;
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter((part) => part.trim()).length : 0;
  return {
    characters,
    charactersNoSpaces,
    lines,
    words,
    sentences,
    paragraphs,
    readingMinutes: words / 220,
    speakingMinutes: words / 150,
  };
}

export function formatMinutes(minutes: number) {
  if (minutes <= 0) return '0 min';
  if (minutes < 1) return 'Under 1 min';
  return `${Math.round(minutes)} min`;
}

export function uniqueLines(text: string, options: { caseInsensitive: boolean; trim: boolean; dropEmpty: boolean }) {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = options.trim ? line.trim() : line;
    if (options.dropEmpty && trimmed === '') continue;
    const key = options.caseInsensitive ? trimmed.toLowerCase() : trimmed;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(options.trim ? trimmed : line);
  }
  return lines.join('\n');
}

export type SortMode = 'az' | 'za' | 'short' | 'long' | 'num' | 'reverse';

export function sortLines(text: string, mode: SortMode, options: { caseInsensitive: boolean; dropEmpty: boolean }) {
  let lines = text.replace(/\r\n/g, '\n').split('\n');
  if (options.dropEmpty) lines = lines.filter((line) => line.trim() !== '');
  if (mode === 'reverse') return [...lines].reverse().join('\n');
  const collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: options.caseInsensitive ? 'accent' : 'variant',
  });
  const sorted = [...lines].sort((left, right) => {
    if (mode === 'short' || mode === 'long') {
      const delta = left.length - right.length;
      return mode === 'short' ? delta : -delta;
    }
    if (mode === 'num') return collator.compare(left, right);
    const delta = options.caseInsensitive ? left.localeCompare(right, undefined, { sensitivity: 'accent' }) : left.localeCompare(right);
    return mode === 'za' ? -delta : delta;
  });
  return sorted.join('\n');
}

export function findReplace(
  text: string,
  find: string,
  replace: string,
  options: { regex: boolean; caseInsensitive: boolean },
) {
  if (!find) return { text, count: 0 };
  if (!options.regex) {
    const haystack = options.caseInsensitive ? text.toLowerCase() : text;
    const needle = options.caseInsensitive ? find.toLowerCase() : find;
    if (!needle) return { text, count: 0 };
    let count = 0;
    let output = '';
    let start = 0;
    let cursor = 0;
    while (cursor <= haystack.length) {
      const at = haystack.indexOf(needle, cursor);
      if (at === -1) break;
      output += text.slice(start, at) + replace;
      count += 1;
      start = at + needle.length;
      cursor = at + Math.max(needle.length, 1);
    }
    output += text.slice(start);
    return { text: output, count };
  }

  let expression: RegExp;
  try {
    expression = new RegExp(find, options.caseInsensitive ? 'gi' : 'g');
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Invalid regular expression.');
  }
  let count = 0;
  const next = text.replace(expression, (match: string, ...rest: unknown[]) => {
    count += 1;
    const hasNamed = rest.length > 0 && typeof rest[rest.length - 1] === 'object' && rest[rest.length - 1] !== null;
    const groups = rest.slice(0, Math.max(0, rest.length - (hasNamed ? 3 : 2)));
    return replace.replace(/\$(\d+|&)/g, (_, token: string) => {
      if (token === '&') return match;
      const value = groups[Number(token) - 1];
      return value == null ? '' : String(value);
    });
  });
  return { text: next, count };
}
