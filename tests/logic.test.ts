import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeUtf8, encodeUtf8 } from '../src/lib/codec';
import { hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from '../src/lib/color';
import { jsonToCsv, parseCsv, rowsToJson } from '../src/lib/csv';
import { diffLines } from '../src/lib/diff';
import { digest } from '../src/lib/hash';
import { generatePassword } from '../src/lib/password';
import { parsePageRanges } from '../src/lib/ranges';
import { categories, suggestTools, tools } from '../src/lib/registry';
import { convertCase, countText, findReplace, sortLines, uniqueLines } from '../src/lib/text';
import { interpretTime } from '../src/lib/time';
import { convertUnit } from '../src/lib/units';

test('registry lists at least 30 tools across 6 categories', () => {
  assert.ok(tools.length >= 30);
  assert.equal(categories.length, 6);
  const slugs = new Set(tools.map((tool) => tool.slug));
  assert.equal(slugs.size, tools.length);
  const ranks = tools.map((tool) => tool.popularRank).filter((rank) => rank != null);
  assert.equal(new Set(ranks).size, ranks.length);
  const view = readFileSync(new URL('../src/tools/view.tsx', import.meta.url), 'utf8');
  for (const tool of tools) assert.ok(view.includes(`'${tool.slug}'`), tool.slug);
});

test('file suggestions follow the file type', () => {
  assert.equal(suggestTools({ name: 'photo.png', type: 'image/png' })[0]?.slug, 'image-compressor');
  assert.equal(suggestTools({ name: 'notes.pdf', type: 'application/pdf' })[0]?.slug, 'merge-pdf');
  assert.ok(suggestTools({ name: 'table.csv', type: 'text/csv' }).some((tool) => tool.slug === 'csv-to-json'));
  assert.ok(suggestTools({ name: 'data.json', type: 'application/json' }).some((tool) => tool.slug === 'json-formatter'));
  assert.equal(suggestTools({ name: 'blob.bin', type: 'application/octet-stream' }).length, 0);
});

test('csv survives quotes and converts both ways', () => {
  const rows = parseCsv('name,note\n"Doe, Ada","she said ""hi"""\nGrace,hopper');
  assert.deepEqual(rows[1], ['Doe, Ada', 'she said "hi"']);
  const json = rowsToJson(rows, true);
  assert.equal(json[0].name, 'Doe, Ada');
  const csv = jsonToCsv([{ name: 'Ada', qty: 2 }, { name: 'Grace', city: 'NY' }]);
  assert.match(csv, /^name,qty,city\nAda,2,\nGrace,,NY$/);
});

test('line diff, case, sort, unique, and replace', () => {
  const diff = diffLines('a\nb', 'a\nc');
  assert.deepEqual(diff.map((part) => part.type), ['same', 'del', 'add']);
  assert.equal(convertCase('hello world', 'title'), 'Hello World');
  assert.equal(convertCase('Hello World', 'snake'), 'hello_world');
  assert.equal(uniqueLines('a\na\nb', { caseInsensitive: false, trim: false, dropEmpty: false }), 'a\nb');
  assert.equal(sortLines('b\na\n10\n2', 'num', { caseInsensitive: true, dropEmpty: false }).split('\n')[0], '2');
  assert.deepEqual(findReplace('a a a', 'a', 'b', { regex: false, caseInsensitive: false }), { text: 'b b b', count: 3 });
  assert.equal(findReplace('cat', 'c(at)', '$1', { regex: true, caseInsensitive: false }).text, 'at');
  assert.equal(countText('one two three').words, 3);
  assert.equal(countText('').words, 0);
});

test('color, units, time, base64, and sha-256', async () => {
  const red = hexToRgb('#f00');
  assert.deepEqual(red, { r: 255, g: 0, b: 0 });
  assert.equal(rgbToHex(red!), '#ff0000');
  const hsl = rgbToHsl(red!);
  assert.equal(Math.round(hsl.h), 0);
  assert.equal(Math.round(hsl.s), 100);
  assert.equal(Math.round(hsl.l), 50);
  assert.equal(rgbToHex(hslToRgb(hsl.h, hsl.s, hsl.l)), '#ff0000');
  assert.equal(convertUnit('length', 'km', 'm', 1), 1000);
  assert.equal(convertUnit('temperature', 'F', 'C', 32), 0);
  assert.equal(convertUnit('data', 'KiB', 'B', 1), 1024);
  assert.equal(interpretTime('0')?.iso, '1970-01-01T00:00:00.000Z');
  assert.equal(encodeUtf8('hi'), 'aGk=');
  assert.equal(decodeUtf8('aGk=').text, 'hi');
  const hash = await digest('SHA-256', new TextEncoder().encode('abc'));
  assert.equal(hash.hex, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('passwords honor length and character sets', () => {
  const { password } = generatePassword({ length: 24, lower: true, upper: false, digits: false, symbols: false, avoidAmbiguous: true });
  assert.equal(password.length, 24);
  assert.match(password, /^[a-z]+$/);
  assert.doesNotMatch(password, /[0Oo1lI]/);
});

test('page ranges keep order and reject pages that do not exist', () => {
  assert.deepEqual(parsePageRanges('2, 1-2', 3), [1, 0, 1]);
  assert.throws(() => parsePageRanges('9', 2), /does not fit/);
});
