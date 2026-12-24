"use strict";

const assert = require("node:assert/strict");
const vscode = require("vscode");

exports.run = async function () {
  const ext = vscode.extensions.getExtension("galaxy-atlas.vscode-markdown-refinements");
  assert.ok(ext, "Missing extension");
  const api = await ext.activate();
  assert.equal(typeof api.extendMarkdownIt, "function");

  const doc = await vscode.workspace.openTextDocument({
    language: "markdown",
    content: "| 名称    | 说明 |\n| ------- | --- |\n| 订单 | 一条很长的说明 |\n"
  });
  const edits = await vscode.commands.executeCommand(
    "vscode.executeFormatDocumentProvider", doc.uri, { tabSize: 2, insertSpaces: true }
  );
  assert.ok(edits?.length, "No formatting edits returned");
  const edit = new vscode.WorkspaceEdit();
  edit.set(doc.uri, edits);
  assert.ok(await vscode.workspace.applyEdit(edit));
  assert.equal(doc.getText().replace(/\r\n/g, "\n"), "| 名称 | 说明 |\n| --- | --- |\n| 订单 | 一条很长的说明 |\n");
  const html = await vscode.commands.executeCommand("markdown.api.render", "## 安装步骤");
  assert.ok(html.includes('id="安装步骤"'));
  assert.ok(html.includes('id="' + encodeURIComponent("安装步骤") + '"'));
  console.log("Verified compact formatting and Unicode anchors in VS Code " + vscode.version);
};
