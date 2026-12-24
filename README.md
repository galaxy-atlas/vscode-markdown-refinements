# Markdown Refinements

Format Markdown tables without padding each column to the width of its longest cell. Follow links to Unicode headings in the built-in VS Code preview.

## Compact tables

Open a Markdown file and choose **Format Document With… → Configure Default Formatter… → Markdown Refinements**. Run **Format Document** or enable **Editor: Format On Save**. You can also put the following in your VS Code settings.

```json
{
  "[markdown]": {
    "editor.defaultFormatter": "galaxy-atlas.vscode-markdown-refinements",
    "editor.formatOnSave": true
  }
}
```

The formatter uses one space on either side of each cell. Alignment markers still control the rendered table.

```md
| Name | Description | Count |
| :--- | --- | ---: |
| ID | A unique order identifier | 1 |
| Status | Pending | 12 |
```

No ignore comment is needed. Existing `<!-- prettier-ignore -->` comments still protect the following block. Remove the comment if you want the formatter to compact that table.

### Prettier version

In a trusted workspace the formatter selects Prettier in this order.

1. The module specified by `prettier.prettierPath`. Relative paths start at the workspace folder, or the document folder for a standalone file.
2. The nearest `node_modules/prettier` starting at the document folder and walking up through its parents.
3. A global install from npm, pnpm or Yarn Classic, in that order, only when `prettier.resolveGlobalModules` is `true`.
4. The bundled Prettier.

The formatter uses the Markdown parser and printer from the same Prettier installation. It supports Prettier 3.x. If the selected module cannot load or is incompatible, the formatter reports the problem and leaves the file unchanged. Reload the VS Code window after replacing an installed Prettier version.

In trusted local workspaces the formatter reads the file’s Prettier configuration and checks the workspace root’s `.prettierignore`. Restricted Mode uses only bundled Prettier and skips project configuration and plugins. Selecting this formatter affects **Format Document** and format on save. A separate Prettier CLI run still uses its own settings.

## Unicode heading links

In `index.md`, write `[Setup](guide.md#安装步骤)`. In `guide.md`, add the heading `## 安装步骤`. Open `index.md` and run **Markdown: Open Preview to the Side**. Click **Setup** to jump to the heading in the same dynamic preview.

Keep `markdown.preview.openMarkdownLinks` set to `inPreview` and `markdown.preview.scrollPreviewWithEditor` enabled. Both are defaults. Inline links and reference links work with the same fragment.

The extension preserves each original heading ID and adds an encoded alias for headings with non-ASCII characters. This feature relies on the built-in preview’s `code-line` and `data-line` markup. It does not change navigation history.

## 中文说明

- **紧凑表格**。在 Markdown 文件中将默认格式化器设为 **Markdown Refinements**。执行格式化或启用保存时格式化后，单元格两侧各留一个空格，保留列对齐标记。新表格无需添加 `<!-- prettier-ignore -->`。已有注释继续生效。
- **Prettier 版本**。在受信任的工作区中，依次查找 `prettier.prettierPath` 指定的版本、项目版本、允许使用的全局版本和内置版本。全局查找需要启用 `prettier.resolveGlobalModules`。仅支持 Prettier 3.x。选中的版本不可用时，扩展提示原因并保留原文。受限模式只使用内置版本。
- **中文标题跳转**。使用 VS Code 内置侧边预览，点击指向其他 Markdown 文件的中文标题链接即可定位。正文链接和文末引用定义均可使用。

## Development

Use Node.js 22.14 or newer. Run `npm ci`, `npm test` and `npm run package` to build the VSIX in `dist/`. To test in a separate VS Code window, run `code --extensionDevelopmentPath=.` in the repository root.

## License

[MIT](https://github.com/galaxy-atlas/vscode-markdown-refinements/blob/main/LICENSE)
