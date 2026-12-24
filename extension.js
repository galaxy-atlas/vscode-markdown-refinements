"use strict";

const vscode = require("vscode");
const anchors = require("./anchors");

exports.activate = function (context) {
  let lastError;
  const provider = {
    async provideDocumentFormattingEdits(document, options, token) {
      const source = document.getText();
      const version = document.version;
      const folder = vscode.workspace.getWorkspaceFolder(document.uri);
      const file = document.uri.scheme === "file" ? document.uri.fsPath : undefined;
      const { formatMarkdown } = require("./format");
      const settings = vscode.workspace.getConfiguration("prettier", document);
      let result;
      try {
        result = await formatMarkdown(source, {
          file,
          root: folder?.uri.scheme === "file" ? folder.uri.fsPath : undefined,
          trusted: vscode.workspace.isTrusted,
          prettierPath: settings.get("prettierPath"),
          resolveGlobalModules: settings.get("resolveGlobalModules", false),
          tabWidth: options.tabSize,
          useTabs: !options.insertSpaces,
          endOfLine: document.eol === vscode.EndOfLine.CRLF ? "crlf" : "lf"
        });
        lastError = undefined;
      } catch (error) {
        if (!token.isCancellationRequested && lastError !== error.message) {
          lastError = error.message;
          void vscode.window.showErrorMessage("Markdown Refinements: " + error.message);
        }
        return [];
      }
      if (token.isCancellationRequested || document.version !== version || result === source) return [];
      const range = new vscode.Range(document.positionAt(0), document.positionAt(source.length));
      return [vscode.TextEdit.replace(range, result)];
    }
  };
  context.subscriptions.push(vscode.languages.registerDocumentFormattingEditProvider("markdown", provider));
  return anchors;
};
