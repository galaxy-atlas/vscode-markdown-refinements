"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { mkdtemp, writeFile, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const prettier = require("prettier");
const { formatMarkdown } = require("../format");

const input = "| 名称    | 说明        |\n| ------- | ----------- |\n| 订单项  | 比标题更长的说明 |\n";
const output = "| 名称 | 说明 |\n| --- | --- |\n| 订单项 | 比标题更长的说明 |\n";

test("compact tables without a directive, independently of print width", async () => {
  for (const proseWrap of ["always", "never", "preserve"]) {
    for (const printWidth of [10, 120]) {
      assert.equal(await formatMarkdown(input, { printWidth, proseWrap }), output);
      assert.equal(await formatMarkdown(output, { printWidth, proseWrap }), output);
    }
  }
});

test("keep column alignment, empty cells and escaped pipes", async () => {
  const source = [
    "Left|Middle|Right|Other",
    ":-----|:------:|------:|-----",
    "a\\|b | `x\\|y` | | [link](a.md#标题)",
    "| | *text* | [#Ref] | |",
    "",
    "[#Ref]: other.md#标题"
  ].join("\n");
  const expected = [
    "| Left | Middle | Right | Other |",
    "| :--- | :---: | ---: | --- |",
    "| a\\|b | `x\\|y` |  | [link](a.md#标题) |",
    "|  | _text_ | [#Ref] |  |",
    "",
    "[#Ref]: other.md#标题",
    ""
  ].join("\n");
  assert.equal(await formatMarkdown(source), expected);
  assert.equal(await formatMarkdown(expected), expected);
});

test("preserve blockquote and list nesting", async () => {
  const indent = (value, prefix) => value.trimEnd().split("\n").map(line => prefix + line).join("\n") + "\n";
  for (const [before, prefix] of [["", "> "], ["- item\n\n", "  "]]) {
    assert.equal(await formatMarkdown(before + indent(input, prefix)), before + indent(output, prefix));
  }
});

test("respect explicit ignores while formatting the next table", async () => {
  const ignored = "<!-- prettier-ignore -->\n" + input;
  assert.equal(await formatMarkdown(ignored + "\n" + input), ignored + "\n" + output);
});

test("preserve CRLF and handle a single column", async () => {
  const source = "| Key  |\r\n| ------ |\r\n| x |\r\n";
  assert.equal(await formatMarkdown(source, { endOfLine: "crlf" }), "| Key |\r\n| --- |\r\n| x |\r\n");
});

test("use regular Prettier behavior outside tables, including code blocks", async () => {
  const source = "#   Title\n\nText | with a pipe.\n\n~~~text\n" + input + "~~~\n\n```js\nconst a=1\n```\n";
  assert.equal(await formatMarkdown(source), await prettier.format(source, { parser: "markdown" }));
});

test("read trusted configuration and skip ignored files", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "markdown-refinements-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, ".prettierrc.json"), '{"semi":false}');
  await writeFile(path.join(root, ".prettierignore"), "skip.md\n");
  const options = { root, file: path.join(root, "example.md"), trusted: true };
  const source = "```js\nlet x=1\n```\n\n" + input;
  assert.equal(await formatMarkdown(source, options), "```js\nlet x = 1\n```\n\n" + output);
  assert.equal(await formatMarkdown(source, { ...options, file: path.join(root, "skip.md") }), source);
  await writeFile(path.join(root, ".prettierrc.json"), "invalid");
  assert.equal(await formatMarkdown(input, { ...options, trusted: false }), output);
});
