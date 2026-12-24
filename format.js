"use strict";

const path = require("node:path");
const { createRequire } = require("node:module");
const prettier = require("prettier");
const compactTables = require("./compact-tables");

exports.formatMarkdown = async function (source, { file, root, trusted, ...editorOptions } = {}) {
  let config = {};
  // Prettier configuration and third-party plugins can execute workspace code.
  if (file && trusted) {
    const ignorePath = path.join(root ?? path.dirname(file), ".prettierignore");
    const info = await prettier.getFileInfo(file, { ignorePath, resolveConfig: false });
    if (info.ignored) return source;
    config = (await prettier.resolveConfig(file, { editorconfig: true, useCache: false })) ?? {};
  }
  const plugins = (config.plugins ?? []).map(plugin =>
    typeof plugin === "string" ? createRequire(file).resolve(plugin) : plugin
  );
  return prettier.format(source, {
    ...editorOptions,
    ...config,
    filepath: file,
    parser: "markdown",
    plugins: [...plugins, compactTables]
  });
};
