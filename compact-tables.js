"use strict";

const markers = { left: ":---", center: ":---:", right: "---:" };

module.exports = function compactTables({ doc }, markdown) {
  const base = markdown.printers.mdast;
  const { breakParent, hardline, join } = doc.builders;

  function print(path, options, printChild, args) {
    if (path.node.type !== "table") return base.print(path, options, printChild, args);

    // Use Prettier’s parsed cells and inline printer. Splitting on pipes would
    // also split escaped pipes in links, ordinary text and inline code.
    const cellOptions = { ...options, printWidth: Infinity, endOfLine: "lf" };
    const rows = path.map(
      row => row.map(() => doc.printer.printDocToString(printChild(), cellOptions).formatted, "children"),
      "children"
    );
    const separator = rows[0].map((_, i) => markers[path.node.align[i]] ?? "---");
    rows.splice(1, 0, separator);
    const lines = rows.map(cells => "| " + cells.join(" | ") + " |");
    return [breakParent, join(hardline, lines)];
  }

  // Give the printer a distinct name without modifying the shared Prettier plugin.
  return {
    parsers: { markdown: { ...markdown.parsers.markdown, astFormat: "compact-markdown" } },
    printers: { "compact-markdown": { ...base, print } }
  };
};
