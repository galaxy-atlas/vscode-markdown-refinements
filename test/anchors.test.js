"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const MarkdownIt = require("markdown-it");
const { extendMarkdownIt } = require("../anchors");

// VS Code sets the slug and source line before calling the contributed renderer.
function render(id, line = "43", previous) {
  const md = new MarkdownIt();
  if (previous) md.renderer.rules.heading_open = previous;
  assert.equal(extendMarkdownIt(md), md);
  const renderHeading = md.renderer.rules.heading_open;
  md.renderer.rules.heading_open = (tokens, i, options, env, self) => {
    if (id !== null) tokens[i].attrSet("id", id);
    if (line !== null) tokens[i].attrSet("data-line", line);
    return renderHeading(tokens, i, options, env, self);
  };
  return md.render("## Example");
}

for (const id of ["安装步骤", "共同基线sharedbaseline", "属性-1", "手順", "시작", "café", "📘"]) {
  test("Preserve the ID and resolve the encoded fragment for " + id, () => {
    const html = render(id, "0");
    assert.ok(html.includes('<h2 id="' + id + '" data-line="0">'));
    assert.ok(html.includes('class="code-line" data-line="0" id="' + encodeURIComponent(id) + '"'));
    assert.equal(html.match(/<span/g).length, 1);
  });
}

test("Keep ordinary headings and incomplete source metadata untouched", () => {
  for (const [id, line] of [["getting-started", "4"], [null, "4"], ["", "0"], ["安装", null], ["安装", "4x"]]) {
    assert.doesNotMatch(render(id, line), /<span/);
  }
});

test("Respect a pre-existing heading renderer", () => {
  const html = render("安装", "16", (tokens, i, options, env, self) => {
    tokens[i].attrSet("class", "custom");
    return self.renderToken(tokens, i, options);
  });
  assert.match(html, /class="custom">/);
  assert.match(html, /class="code-line" data-line="16"/);
});

test("Escape punctuation without allowing markup in a fragment", () => {
  const html = render('安装"><script>');
  assert.doesNotMatch(html, /<script>/);
  assert.ok(html.includes("%22%3E%3Cscript%3E"));
});
