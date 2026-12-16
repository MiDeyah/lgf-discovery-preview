// design-system/tokens.json from assets/ds/tokens.css, the one source. Never edit the JSON.
//   npm run tokens          write it
//   npm run tokens:check    fail when it is out of date
import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../../assets/ds/tokens.css', import.meta.url);
const target = new URL('../tokens.json', import.meta.url);
const css = readFileSync(source, 'utf8');

// One declaration per line: --name: value; /* note */ ; a comment alone on its line opens a group.
function declarations(block) {
  const out = [];
  let group = '';
  for (const line of block.split('\n')) {
    const head = line.match(/^\s*\/\*\s*(.+?)\s*\*\/\s*$/);
    if (head) { group = head[1]; continue; }
    const token = line.match(/^\s*(?:(?::root|\[data-world=\w+\])\s*\{\s*)?(--[\w-]+):\s*(.+?);\s*(?:\/\*\s*(.+?)\s*\*\/)?/);
    if (!token) continue;
    for (const [, name, value] of line.matchAll(/(--[\w-]+):\s*((?:url\("[^"]*"\)|[^;])+);/g)) out.push({ name, value: value.trim(), group, note: name === token[1] ? token[3] : undefined });
  }
  return out;
}
const block = (from, start = 0) => {
  const at = css.indexOf(from, start);
  if (at < 0) throw new Error(`tokens.css has no "${from}"`);
  let depth = 0;
  for (let i = css.indexOf('{', at); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && !--depth) return css.slice(css.indexOf('{', at) + 1, i);
  }
};
const semanticsAt = css.indexOf('= 2 Semantics');
const tokens = { source: 'assets/ds/tokens.css', primitives: {}, worlds: { paper: {}, conversation: {} } };
for (const { name, value, group, note } of declarations(block(':root {'))) tokens.primitives[name] = { value, group, ...(note ? { note } : {}) };
for (const [, width] of css.slice(0, semanticsAt).matchAll(/@media \(max-width: (\d+)px\)/g)) {
  for (const { name, value } of declarations(block(`@media (max-width: ${width}px)`))) (tokens.primitives[name].below ??= {})[`${width}px`] = value;
}
for (const { name, value, note } of declarations(block('[data-world=paper] {', semanticsAt))) tokens.worlds.paper[name] = { value, ...(note ? { note } : {}) };
for (const { name, value, note } of declarations(block('[data-world=conversation] {', semanticsAt))) tokens.worlds.conversation[name] = { value, ...(note ? { note } : {}) };

const [p, c] = [Object.keys(tokens.worlds.paper), Object.keys(tokens.worlds.conversation)];
if (p.join() !== c.join()) throw new Error(`The worlds declare different tokens: ${[...p.filter((x) => !c.includes(x)), ...c.filter((x) => !p.includes(x))]}`);
const json = `${JSON.stringify(tokens, null, 2)}\n`;
if (process.argv.includes('--check')) {
  let now = '';
  try { now = readFileSync(target, 'utf8'); } catch {}
  if (now !== json) { console.error('design-system/tokens.json is out of date: npm run tokens'); process.exit(1); }
  console.log(`tokens.json matches tokens.css: ${Object.keys(tokens.primitives).length} primitives, ${p.length} semantics in two worlds`);
} else {
  writeFileSync(target, json);
  console.log(`wrote ${Object.keys(tokens.primitives).length} primitives, ${p.length} semantics in two worlds`);
}
