"use strict";

module.exports = {
  extendMarkdownIt(md) {
    const previous = md.renderer.rules.heading_open;
    md.renderer.rules.heading_open = function (tokens, index, options, env, renderer) {
      const html = previous
        ? previous(tokens, index, options, env, renderer)
        : renderer.renderToken(tokens, index, options);
      const token = tokens[index];
      const id = token.attrGet("id");
      const line = token.attrGet("data-line");
      if (!id || !/^\d+$/.test(line) || !/[^\x00-\x7F]/.test(id)) return html;
      // VS Code's preview looks up an encoded fragment by source line.
      // Leave the original heading id in place for ordinary local links.
      const alias = md.utils.escapeHtml(encodeURIComponent(id));
      return html + '<span aria-hidden="true" class="code-line" data-line="' + line + '" id="' + alias + '"></span>';
    };
    return md;
  }
};
