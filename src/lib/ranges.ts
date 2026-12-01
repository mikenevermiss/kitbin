export function parsePageRanges(input: string, count: number) {
  const pages: number[] = [];
  if (!input.trim()) throw new Error('Enter at least one page or range.');
  for (const part of input.split(',')) {
    const token = part.trim();
    if (!token) continue;
    const range = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      let start = Number(range[1]);
      let end = Number(range[2]);
      if (start > end) [start, end] = [end, start];
      if (start < 1 || end > count) throw new Error(`Range ${token} does not fit a ${count}-page PDF.`);
      for (let page = start; page <= end; page += 1) pages.push(page - 1);
      continue;
    }
    if (/^\d+$/.test(token)) {
      const page = Number(token);
      if (page < 1 || page > count) throw new Error(`Page ${page} does not fit a ${count}-page PDF.`);
      pages.push(page - 1);
      continue;
    }
    throw new Error(`Could not read “${token}”. Use pages like 1-3, 5.`);
  }
  if (!pages.length) throw new Error('Enter at least one page or range.');
  return pages;
}
