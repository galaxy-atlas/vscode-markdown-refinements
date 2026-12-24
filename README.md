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

The extension bundles Prettier for document formatting. In trusted local workspaces it loads the file’s Prettier configuration and checks the workspace root’s `.prettierignore`. In Restricted Mode it skips project configuration and plugins. Selecting this formatter affects VS Code’s **Format Document** command and format on save. A separate Prettier CLI run still uses its own settings.

## Unicode heading links

In `index.md`, write `[Setup](guide.md#安装步骤)`. In `guide.md`, add the heading `## 安装步骤`. Open `index.md` and run **Markdown: Open Preview to the Side**. Click **Setup** to jump to the heading in the same dynamic preview.

Keep `markdown.preview.openMarkdownLinks` set to `inPreview` and `markdown.preview.scrollPreviewWithEditor` enabled. Both are defaults. Inline links and reference links work with the same fragment.

The extension preserves each original heading ID and adds an encoded alias for headings with non-ASCII characters. This feature relies on the built-in preview’s `code-line` and `data-line` markup. It does not change navigation history.

## 中文说明

- **紧凑表格**。在 Markdown 文件中将默认格式化器设为 **Markdown Refinements**。执行格式化或启用保存时格式化后，单元格两侧各留一个空格，保留列对齐标记。新表格无需添加 `<!-- prettier-ignore -->`。已有注释继续生效。
- **中文标题跳转**。使用 VS Code 内置侧边预览，点击指向其他 Markdown 文件的中文标题链接即可定位。正文链接和文末引用定义均可使用。

## Development

Use Node.js 22.14 or newer. Run `npm ci`, `npm test` and `npm run package` to build the VSIX. To test in a separate VS Code window, run `code --extensionDevelopmentPath=.` in the repository root.

## License

[MIT](https://github.com/galaxy-atlas/vscode-markdown-refinements/blob/main/LICENSE)
