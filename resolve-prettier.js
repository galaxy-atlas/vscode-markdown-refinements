"use strict";

const { execFile } = require("node:child_process");
const { existsSync } = require("node:fs");
const { createRequire } = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { promisify } = require("node:util");

const run = promisify(execFile);
let globalLookup;

async function globalPrettier() {
  // Only run fixed commands, outside the workspace. Never use a project path as shell input.
  for (const command of ["npm root -g", "pnpm root -g", "yarn global dir"]) {
    const [tool, ...args] = command.split(" ");
    const options = { cwd: os.homedir(), timeout: 5000, windowsHide: true };
    try {
      const { stdout } = process.platform === "win32"
        ? await run("cmd.exe", ["/d", "/c", command], options)
        : await run(tool, args, options);
      const root = stdout.trim();
      if (!path.isAbsolute(root)) continue;
      const candidate = path.join(root, tool === "yarn" ? "node_modules" : "", "prettier");
      if (existsSync(candidate)) return candidate;
    } catch {
      // This package manager may be missing or may not support global installs.
    }
  }
}

function projectPrettier(directory) {
  // A normal require.resolve can search NODE_PATH even when global lookup is disabled.
  for (let dir = directory; dir; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", "prettier");
    if (existsSync(candidate)) return candidate;
    if (dir === path.dirname(dir)) break;
  }
}

function loadPrettier(location) {
  try {
    const entry = require.resolve(location);
    const prettier = require(entry);
    if (!/^3\./.test(prettier.version)) {
      throw new Error("Expected Prettier 3.x, found " + (prettier.version ?? "an unknown version"));
    }
    // Resolve the printer from this exact installation, including pnpm symlinks.
    const markdown = createRequire(entry)("prettier/plugins/markdown");
    if (!markdown.parsers?.markdown || !markdown.printers?.mdast || !prettier.doc?.printer) {
      throw new Error("Missing Prettier Markdown parser or printer");
    }
    return { prettier, markdown };
  } catch (error) {
    throw new Error("Cannot use Prettier at " + location + ". " + error.message, { cause: error });
  }
}

exports.resolvePrettier = async function (
  { file, root, trusted, prettierPath, resolveGlobalModules },
  findGlobal = () => (globalLookup ??= globalPrettier())
) {
  if (trusted) {
    const dir = file ? path.dirname(file) : root;
    if (prettierPath) {
      if (!path.isAbsolute(prettierPath) && !root && !dir) {
        throw new Error("Relative prettier.prettierPath requires a workspace folder or a saved file.");
      }
      const location = path.isAbsolute(prettierPath) ? prettierPath : path.resolve(root ?? dir, prettierPath);
      return loadPrettier(location);
    }
    const local = projectPrettier(dir);
    if (local) return loadPrettier(local);
    if (resolveGlobalModules === true) {
      const global = await findGlobal();
      if (global) return loadPrettier(global);
    }
  }
  return loadPrettier(require.resolve("prettier"));
};
