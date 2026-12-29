#!/usr/bin/env node
// 从各项目上游数据自动重算索引页描述中的数字（型号数 / 词数 / 概念数等），
// 只改 src/data/pages-meta.json 里对应站点的 tagline，不改版式与其他元数据。
// 用法：GH_TOKEN=$(gh auth token) node scripts/refresh-descriptions.mjs
import fs from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const META = path.join(ROOT, "src/data/pages-meta.json");
const OWNER = "logic77lhl";
const token = process.env.GITHUB_TOKEN;
const headers = {
  "User-Agent": "logic77lhl-hub",
  Accept: "application/vnd.github+json",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function api(p) {
  const res = await fetch(`https://api.github.com${p}`, { headers });
  if (!res.ok) throw new Error(`API ${p} -> HTTP ${res.status}`);
  return res.json();
}
async function raw(repo, file, branch = "main") {
  const res = await fetch(
    `https://api.github.com/repos/${OWNER}/${repo}/contents/${file}?ref=${branch}`,
    { headers: { ...headers, Accept: "application/vnd.github.raw+json" } }
  );
  if (!res.ok) throw new Error(`raw ${repo}/${file} -> HTTP ${res.status}: ${(await res.text()).slice(0,120)}`);
  return res.text();
}
const fmt = (n) => Number(n).toLocaleString("en-US");

// 每条规则：从上游数据算出真实数字，生成 tagline
const RULES = [
  {
    name: "word-checkin",
    async value() {
      const win = {};
      for (const f of ["cet4", "cet6", "ielts", "kaoyan", "peppa"]) {
        runInNewContext(await raw("word-checkin", `data/${f}.js`), { window: win });
      }
      return Object.values(win.__BOOKS || {}).reduce((a, b) => a + (b.words || []).length, 0);
    },
    text: (n) => `四六级 / 考研 / 雅思 ${fmt(n)} 词，打开就能背，进度存本地`,
  },
  {
    name: "ai-atlas",
    async value() {
      const h = await raw("ai-atlas", "index.html");
      const i = h.indexOf("const DATA = [");
      const j = h.indexOf("\n];", i);
      if (i < 0 || j < 0) throw new Error("ai-atlas DATA 未找到");
      return (h.slice(i, j).match(/\{\s*id:/g) || []).length;
    },
    text: (n) => `${fmt(n)} 个概念的来路、现状与边界，一页离线看完`,
  },
  {
    name: "hardware-specs",
    async value() {
      const win = {};
      runInNewContext(await raw("hardware-specs", "data/specs.js"), { window: win });
      return (win.HW_DATA?.categories || []).length;
    },
    text: (n) => `CPU / GPU / 内存 / 硬盘等 ${fmt(n)} 大板块的量化指标，官方来源可点、每月自动更新跑分`,
  },
  {
    name: "star-pulse",
    async value() {
      const list = await api(`/repos/${OWNER}/star-pulse/contents/data/snapshots?ref=main`);
      const latest = list.filter((x) => x.name.endsWith(".json")).sort((a, b) => a.name.localeCompare(b.name)).at(-1);
      if (!latest) throw new Error("star-pulse 无快照");
      const snap = JSON.parse(await raw("star-pulse", `data/snapshots/${latest.name}`));
      return snap.count ?? (snap.repos || []).length;
    },
    text: (n) => `每天给 ${fmt(n)} 个项目拍一张星数快照，按周增排名`,
  },
  {
    name: "stanford-ai-courses",
    async value() {
      const courses = JSON.parse(await raw("stanford-ai-courses", "data/courses.json"));
      const paths = await raw("stanford-ai-courses", "docs/learning-paths.md");
      return { courses: courses.length, paths: (paths.match(/^## \d+\./gm) || []).length };
    },
    text: (v) => `${fmt(v.courses)} 门 AI / ML / Agent 课程速览，另附 ${fmt(v.paths)} 条学习路径`,
  },
  {
    name: "film-annual",
    async value() {
      const d = JSON.parse(await raw("film-annual", "data/films.json"));
      return d.stats?.years ?? new Set((d.films ? Object.values(d.films) : []).map((x) => x.year)).size;
    },
    text: (n) => `${fmt(n)} 年片单、IMDb 年度 Top 30、华语 20 部`,
  },
  {
    name: "ai-engineering-lab",
    async value() {
      const t = await api(`/repos/${OWNER}/ai-engineering-lab/git/trees/main?recursive=1`);
      return (t.tree || []).filter((x) => x.path.startsWith("notebooks/") && x.path.endsWith(".ipynb")).length;
    },
    text: (n) => `独立课程地图：按路线浏览 ${fmt(n)} 篇 Hugging Face、AI 系统与软件工程实战 Notebook`,
  },
];

function updateTagline(text, site, next) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";  // 保持原文件换行符，避免整文件 diff
  const start = text.indexOf(`"${site}": {`);
  if (start < 0) throw new Error(`pages-meta 缺少站点 ${site}`);
  const ends = [`${eol}    },`, `${eol}    }${eol}`].map((s) => text.indexOf(s, start)).filter((i) => i >= 0);
  const end = ends.length ? Math.min(...ends) : -1;
  if (end < 0) throw new Error(`pages-meta 站点块未闭合 ${site}`);
  const block = text.slice(start, end);
  const re = /("tagline":\s*")([^"]*)(")/;
  if (!re.test(block)) throw new Error(`${site} 缺 tagline`);
  return text.slice(0, start) + block.replace(re, (_, a, old, c) => {
    if (old !== next) console.log(`  ${site}: "${old}" -> "${next}"`);
    return a + next + c;
  }) + text.slice(end);
}

let text = fs.readFileSync(META, "utf8");
let changed = 0;
for (const rule of RULES) {
  try {
    const v = await rule.value();
    if (!v || (typeof v === "number" && !Number.isFinite(v))) throw new Error(`invalid value=${v}`);
    const next = rule.text(v);
    const before = text;
    text = updateTagline(text, rule.name, next);
    if (text !== before) changed++;
  } catch (err) {
    console.warn(`skip ${rule.name}: ${err.message}`);
  }
}
if (changed) {
  fs.writeFileSync(META, text, "utf8");
  console.log(`updated ${changed} taglines in ${META}`);
} else {
  console.log("no tagline changes");
}
