"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { mkdir, mkdtemp, rm, symlink, writeFile } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { resolvePrettier } = require("../resolve-prettier");
const { formatMarkdown } = require("../format");

const bundled = require("prettier");
const earlier = require("prettier-3-7");
const earlierPath = path.dirname(require.resolve("prettier-3-7"));

async function workspace(t) {
  const root = await mkdtemp(path.join(tmpdir(), "markdown-refinements-resolve-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = path.join(root, "docs", "example.md");
  await mkdir(path.dirname(file));
  return { root, file, trusted: true, resolveGlobalModules: true };
}

async function linkPackage(directory, target = earlierPath) {
  await mkdir(path.dirname(directory), { recursive: true });
  await symlink(target, directory, process.platform === "win32" ? "junction" : "dir");
}

function noGlobal() {
  assert.fail("Global search must not run");
}

test("resolve explicit paths relative to the workspace before local or global packages", async t => {
  const options = await workspace(t);
  await linkPackage(path.join(options.root, "node_modules", "prettier"), path.dirname(require.resolve("prettier")));
  await linkPackage(path.join(options.root, "tools", "custom"));
  for (const prettierPath of ["./tools/custom", earlierPath, require.resolve("prettier-3-7")]) {
    const result = await resolvePrettier({ ...options, prettierPath }, noGlobal);
    assert.equal(result.prettier, earlier);
    assert.equal(result.markdown, require("prettier-3-7/plugins/markdown"));
  }
});

test("prefer the nearest project, including nested packages and symlinks", async t => {
  const options = await workspace(t);
  await linkPackage(path.join(options.root, "node_modules", "prettier"), path.dirname(require.resolve("prettier")));
  await linkPackage(path.join(options.root, "docs", "node_modules", "prettier"));
  const result = await resolvePrettier(options, noGlobal);
  assert.equal(result.prettier, earlier);
  assert.equal(result.markdown, require("prettier-3-7/plugins/markdown"));
});

test("use a global package only when enabled and no local version exists", async t => {
  const options = await workspace(t);
  assert.equal((await resolvePrettier(options, async () => earlierPath)).prettier, earlier);
  assert.equal((await resolvePrettier(options, async () => undefined)).prettier, bundled);
  delete options.resolveGlobalModules;
  assert.equal((await resolvePrettier(options, noGlobal)).prettier, bundled);
});

test("restricted mode never loads configured, local or global code", async t => {
  const options = await workspace(t);
  const local = path.join(options.root, "node_modules", "prettier");
  await mkdir(local, { recursive: true });
  await writeFile(path.join(local, "index.js"), "throw Error('workspace executed')");
  const result = await resolvePrettier({ ...options, trusted: false, prettierPath: local }, noGlobal);
  assert.equal(result.prettier, bundled);
  assert.equal(result.markdown, require("prettier/plugins/markdown"));
});

test("report broken paths and incompatible versions without silently changing the formatter", async t => {
  const options = await workspace(t);
  await assert.rejects(resolvePrettier({ ...options, prettierPath: "./missing" }, noGlobal), /Cannot use Prettier.*missing/);
  const local = path.join(options.root, "node_modules", "prettier");
  await mkdir(local, { recursive: true });
  await writeFile(path.join(local, "index.js"), "exports.version = '2.8.8';");
  await assert.rejects(resolvePrettier(options, noGlobal), /Expected Prettier 3.x, found 2.8.8/);
});

test("match the selected version outside tables and keep table layout compact", async t => {
  const options = await workspace(t);
  await linkPackage(path.join(options.root, "node_modules", "prettier"));
  const block = "```md\n~~~js\nlet a=1;\n~~~\n```\n";
  const table = "| 名称 | 值 |\n| --- | ---: |\n| 单元格 | 1 |\n";
  const source = block + "\n" + table;
  const original = await earlier.format(block, { parser: "markdown" });
  const recent = await bundled.format(block, { parser: "markdown" });
  assert.notEqual(original, recent, "Fixture must exercise a version-dependent formatting change");
  assert.equal(await formatMarkdown(source, options), original + "\n" + table);
  assert.equal(await formatMarkdown(source, { ...options, prettierPath: require.resolve("prettier") }), recent + "\n" + table);
  assert.equal(await formatMarkdown(source, { ...options, trusted: false }), recent + "\n" + table);
});
