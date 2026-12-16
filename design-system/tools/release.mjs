// The design system's release: what it is, whether this checkout is it, and a pinned copy of it.
// design-system/release.json holds the version and the list of files; the Git tag named there is the
// release itself. Nothing here tags, pushes or publishes.
//   npm run release                       which version and commit this checkout is
//   npm run release:check                 is everything ready to be tagged?  (after tagging: is it the release?)
//   npm run release:copy -- <dir> [ref]   the files a host needs, from the tag (or another ref), with checksums
//   npm run release:storybook             storybook-static/ made ready to be put online
//   node design-system/tools/release.mjs verify     inside such a copy: has anything been edited?
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).toString().trim(); } catch { return null; } };
const sha = (data) => createHash('sha256').update(data).digest('hex');

/** Version, commit and how they relate. state: released | unreleased (no such tag) | later | changed | unknown (no Git) */
export function identity() {
  const { version, tag, repository, storybook } = JSON.parse(read('design-system/release.json'));
  const commit = git('rev-parse', 'HEAD');
  const tagged = git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}^{commit}`);
  const dirty = Boolean(git('status', '--porcelain'));
  const state = !commit ? 'unknown' : dirty ? 'changed' : !tagged ? 'unreleased' : tagged === commit ? 'released' : 'later';
  const words = {
    released: `release ${tag}`,
    unreleased: `prepared as ${version}, not tagged yet`,
    later: `later than release ${tag}`,
    changed: `based on ${version}, with local changes that are not committed`,
    unknown: `based on ${version}; no Git history here to say which commit`,
  }[state];
  return { version, tag, commit, state, words, repository, storybook, source: commit ? `${repository}/tree/${commit}` : repository };
}

/** Every file of the release at a ref, directories spelled out. */
function inventory(ref) {
  const { parts } = JSON.parse(git('show', `${ref}:design-system/release.json`));
  const all = git('ls-tree', '-r', '--name-only', ref).split('\n');
  return parts.flatMap(({ use, files }) => files.flatMap((f) => {
    const found = f.endsWith('/') ? all.filter((x) => x.startsWith(f)) : all.filter((x) => x === f);
    if (!found.length) throw new Error(`${f} is in release.json but not in ${ref}`);
    return found.map((path) => ({ path, use }));
  }));
}

function check() {
  const problems = [];
  const id = identity();
  const { parts } = JSON.parse(read('design-system/release.json'));
  for (const f of parts.flatMap((p) => p.files)) if (!existsSync(join(root, f))) problems.push(`release.json lists ${f}, which does not exist`);
  if (!read('design-system/CHANGELOG.md').includes(`## ${id.version} `)) problems.push(`CHANGELOG.md has no entry for ${id.version}`);
  try { execFileSync(process.execPath, [join(root, 'design-system/tools/tokens.mjs'), '--check'], { stdio: 'ignore' }); } catch { problems.push('tokens.json is out of date: npm run tokens'); }
  if (id.state === 'changed') problems.push('there are uncommitted changes');
  if (id.state === 'later') problems.push(`${id.tag} already exists on another commit: raise the version, never move a tag`);
  if (id.state === 'unknown') problems.push('this is not a Git checkout');
  console.log(`${id.version} · ${id.commit ?? 'no commit'} · ${id.words}`);
  problems.forEach((p) => console.log(`  not ready: ${p}`));
  if (!problems.length) console.log(id.state === 'released' ? '  this checkout is the release' : `  ready: git tag -a ${id.tag} -m "Faraway Design System ${id.version}"`);
  process.exitCode = problems.length ? 1 : 0;
}

function copy(dir, ref) {
  if (!dir) throw new Error('Where to? npm run release:copy -- <dir> [ref]');
  const { tag, version, repository } = identity();
  const from = ref ?? (git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}`) ? tag : null);
  if (!from) throw new Error(`There is no tag ${tag} yet. Name a ref to copy from, for example HEAD.`);
  if (existsSync(dir) && readdirSync(dir).length) throw new Error(`${dir} is not empty. A pinned copy is replaced as a whole: remove it first.`);
  const files = {};
  for (const { path, use } of inventory(from)) {
    const data = execFileSync('git', ['show', `${from}:${path}`], { cwd: root, maxBuffer: 1 << 28 });
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data);
    files[path] = { use, sha256: sha(data) };
  }
  const commit = git('rev-parse', `${from}^{commit}`);
  const isTag = git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}^{commit}`) === commit;
  const at = JSON.parse(git('show', `${from}:design-system/release.json`)).version;
  writeFileSync(join(dir, 'MANIFEST.json'), `${JSON.stringify({ name: 'Faraway Design System', version: at, release: isTag ? tag : null, commit, repository, files }, null, 2)}\n`);
  console.log(`${Object.keys(files).length} files of ${version === at ? version : at} (${isTag ? tag : `${from}, not a release`}, ${commit.slice(0, 7)}) in ${dir}`);
}

function verify() {
  const manifest = JSON.parse(read('MANIFEST.json'));
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return f === '.DS_Store' ? [] : statSync(p).isDirectory() ? walk(p) : [relative(root, p).split('\\').join('/')]; });
  const there = new Set(walk(root)); there.delete('MANIFEST.json');
  const problems = [];
  for (const [path, { sha256 }] of Object.entries(manifest.files)) {
    if (!there.delete(path)) problems.push(`missing ${path}`);
    else if (sha(readFileSync(join(root, path))) !== sha256) problems.push(`edited  ${path}`);
  }
  for (const path of there) problems.push(`added   ${path}`);
  console.log(`Faraway Design System ${manifest.version}, commit ${manifest.commit.slice(0, 7)}: ${problems.length ? `${problems.length} differences from the source` : `${Object.keys(manifest.files).length} files as released`}`);
  problems.forEach((p) => console.log(`  ${p}`));
  process.exitCode = problems.length ? 1 : 0;
}

function storybook() {
  const dir = join(root, 'storybook-static');
  const stamp = existsSync(join(dir, 'faraway-release.json')) ? JSON.parse(readFileSync(join(dir, 'faraway-release.json'), 'utf8')) : null;
  if (!stamp) throw new Error('Build first: npm run build-storybook');
  const now = identity();
  if (stamp.commit !== now.commit || stamp.state === 'changed') throw new Error(`This build is from ${stamp.commit?.slice(0, 7)} (${stamp.words}). Build again from a committed checkout, so the page can name its source.`);
  rmSync(join(dir, 'project.json'), { force: true }); // Storybook's own notes about the machine's setup
  writeFileSync(join(dir, '.nojekyll'), '');
  writeFileSync(join(dir, 'README.md'), `# Faraway Storybook\n\nThe published build of the Faraway Design System's Storybook: ${now.storybook}\n\nVersion ${stamp.version}, ${stamp.words}, built from [${stamp.commit.slice(0, 7)}](${stamp.source}). Generated files only; nothing here is edited by hand.\n\nA prototype for review. The conversation is scripted, states marked *simulated* are set by hand, and drafts are labelled as drafts.\n`);
  console.log(`storybook-static/ is ready: ${stamp.version}, ${stamp.commit.slice(0, 7)}, ${stamp.words}.\nPutting it online is a step of its own and needs a founder's go-ahead: docs/design-system.md, "Publish Storybook".`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command = 'info', ...args] = process.argv.slice(2);
  const run = { info: () => { const i = identity(); console.log(`Faraway Design System ${i.version}\n${i.commit ?? ''}\n${i.words}`); }, check, verify, storybook, copy: () => copy(...args) }[command];
  try { if (!run) throw new Error(`No such command: ${command}`); run(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
