import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const PAGES_DATA = json('src/data/pages.json');
const PAGES = PAGES_DATA.sites || [];
const META = json('src/data/pages-meta.json');
const SITES = read('src/pages/sites/index.astro');
const SYNC = read('scripts/sync-pages.mjs');

test('pages.json 为站点数组且包含全部在列项目', () => {
  assert.ok(Array.isArray(PAGES));
  assert.equal(PAGES_DATA.count, PAGES.length);
  assert.ok(PAGES.length >= 10, `sites=${PAGES.length}`);
});

test('站点条目字段完整（含健康探测与归档标记）', () => {
  for (const s of PAGES) {
    for (const k of ['name', 'url', 'httpStatus', 'htmlKB', 'probeMs', 'archived']) {
      assert.ok(k in s, `${s.name} 缺字段 ${k}`);
    }
  }
});

test('站点名称与地址无重复', () => {
  assert.equal(new Set(PAGES.map((s) => s.name)).size, PAGES.length);
  assert.equal(new Set(PAGES.map((s) => s.url)).size, PAGES.length);
});

test('站点地址均为本账号 GitHub Pages', () => {
  for (const s of PAGES) assert.match(s.url, /^https:\/\/logic77lhl\.github\.io\//);
});

test('健康探测字段类型与取值合法', () => {
  for (const s of PAGES) {
    assert.ok([0, 200, 301, 302, 404, 500, 502, 503].includes(s.httpStatus), `${s.name}:${s.httpStatus}`);
    assert.ok(Number.isFinite(s.htmlKB) && s.htmlKB >= 0);
    assert.ok(Number.isFinite(s.probeMs) && s.probeMs >= 0);
    assert.equal(typeof s.archived, 'boolean');
  }
});

test('hidden 列表中的空壳仓不出现在站点索引', () => {
  const hidden = new Set(META.hidden || []);
  assert.ok(hidden.has('ai-knowledge-base'));
  assert.equal(PAGES.some((s) => hidden.has(s.name)), false);
  assert.match(META.note || '', /hidden/);
});

test('pages-meta 项目条目与索引数量一致且描述合规', () => {
  const hw = (META.sites || {})['hardware-specs'];
  assert.ok(hw, '缺少 hardware-specs 元数据');
  assert.equal(/138 个型号/.test(hw.tagline || ''), false);
  assert.ok(hw.tagline && hw.tagline.length > 8);
});

test('其他静态数据文件可解析', () => {
  for (const f of ['src/data/stats.json', 'src/data/timeline.json']) {
    assert.ok(existsSync(join(ROOT, f)), f);
    assert.ok(json(f), f);
  }
});

test('sync-pages.mjs 实现 hidden 过滤、健康探测与归档标记', () => {
  assert.match(SYNC, /hidden/);
  assert.match(SYNC, /probe\(/);
  assert.match(SYNC, /archived/);
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', join(ROOT, 'scripts/sync-pages.mjs')]));
});

test('站点索引页展示内容体检与待补/归档状态', () => {
  assert.match(SITES, /isThin/);
  assert.match(SITES, /待补/);
  assert.match(SITES, /已归档/);
});

test('Astro 构建脚本齐备', () => {
  const pkg = json('package.json');
  assert.ok(pkg.scripts && pkg.scripts.build);
  assert.ok((pkg.dependencies && pkg.dependencies.astro) || (pkg.devDependencies && pkg.devDependencies.astro));
  assert.ok(existsSync(join(ROOT, 'astro.config.mjs')));
});

test('跟踪脚本不含硬编码密钥', () => {
  const files = ['scripts/sync-pages.mjs', 'scripts/refresh-stats.mjs', 'scripts/add-stats.mjs',
    '.github/workflows/deploy.yml', '.github/workflows/refresh.yml'];
  for (const f of files) {
    assert.equal(/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}/.test(read(f)), false, f);
  }
});

test('开源基础文件齐备（LICENSE / SECURITY / dependabot）', () => {
  for (const f of ['LICENSE', 'README.md', 'SECURITY.md', '.github/dependabot.yml']) {
    assert.ok(existsSync(join(ROOT, f)), f);
  }
});

test('描述数字由上游数据自动刷新（T-09）', () => {
  const script = read('scripts/refresh-descriptions.mjs');
  for (const repo of ['word-checkin', 'ai-atlas', 'hardware-specs', 'star-pulse',
                      'stanford-ai-courses', 'film-annual', 'ai-engineering-lab']) {
    assert.ok(script.includes(repo), `缺上游数据源 ${repo}`);
  }
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', join(ROOT, 'scripts/refresh-descriptions.mjs')]));
  assert.ok(existsSync(join(ROOT, '.github/workflows/refresh-descriptions.yml')));
  assert.match(META.note || '', /refresh-descriptions\.mjs/);
});
