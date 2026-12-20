/**
 * Wave 4 - File 74
 * Accessible catalog presentation.
 * Accessible, RTL-ready catalog, tool form,
 * status, progress and artifact presentation.
 */
import {
  PDF_TOOL_CATALOG,
  PDF_CATEGORIES,
  getTool
} from "./71-contract.mjs";
export const VIEW_VERSION = "4.1.0";
export class PdfViewError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "PdfViewError";
    this.code = code;
    this.details = details;
  }
}
function fail(code, message, details) {
  throw new PdfViewError(code, message, details);
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
export class PdfCatalogView {
  constructor(options = {}) {
    this.options = options;
    this.catalog = options.catalog || PDF_TOOL_CATALOG;
    this.host = null;
    this.element = null;
    this.previewHost = null;
    this.state = null;
  }
  async mount(host) {
    if (!host || typeof document === "undefined") {
      fail("PDF_VIEW_HOST_REQUIRED", "A host element is required.");
    }
    this.host = host;
    this.element = element("section", "pdf-app");
    this.element.dir = this.options.dir || "auto";
    this.element.lang = this.options.lang || "en";
    const shell = element("div", "pdf-shell");
    const toolsPanel = element("aside", "pdf-panel pdf-tools");
    toolsPanel.setAttribute("aria-label", "PDF tools");
    const heading = element("h1", "pdf-title", "PDF Catalog Tools");
    toolsPanel.append(heading);
    this.toolGrid = element("div", "pdf-tool-grid");
    this.toolGrid.setAttribute("role", "listbox");
    this.toolGrid.setAttribute("aria-label", "63 PDF tools");
    for (const category of PDF_CATEGORIES) {
      const tools = this.catalog.filter(tool => tool.category === category);
      if (!tools.length) continue;
      const group = element("div", "pdf-tool-group");
      group.append(element("h2", "pdf-muted", category));
      for (const tool of tools) {
        const button = element("button", "pdf-tool", tool.name);
        button.type = "button";
        button.dataset.toolId = tool.id;
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", "false");
        button.addEventListener("click", () => {
          this.options.onSelectTool?.(tool.id);
        });
        group.append(button);
      }
      this.toolGrid.append(group);
    }
    toolsPanel.append(this.toolGrid);
    const main = element("main", "pdf-panel");
    this.dropzone = element("div", "pdf-dropzone", "Drop PDF files here or choose files");
    this.dropzone.tabIndex = 0;
    this.fileInput = document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.multiple = true;
    this.fileInput.accept = ".pdf,application/pdf,image/*,.docx,.xlsx,.pptx,.html,.txt";
    this.fileInput.className = "pdf-sr-only";
    this.fileInput.setAttribute("aria-label", "Choose PDF files");
    this.fileInput.addEventListener("change", () => {
      this.options.onFiles?.([...this.fileInput.files]);
    });
    this.dropzone.addEventListener("click", () => this.fileInput.click());
    this.dropzone.addEventListener("dragover", event => {
      event.preventDefault();
      this.dropzone.dataset.dragging = "true";
    });
    this.dropzone.addEventListener("dragleave", () => {
      delete this.dropzone.dataset.dragging;
    });
    this.dropzone.addEventListener("drop", event => {
      event.preventDefault();
      delete this.dropzone.dataset.dragging;
      this.options.onFiles?.([...event.dataTransfer.files]);
    });
    main.append(this.dropzone, this.fileInput);
    this.previewHost = element("div", "pdf-preview-host");
    main.append(this.previewHost);
    const inspector = element("aside", "pdf-panel pdf-inspector");
    this.status = element("p", "pdf-status", "Ready");
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.progress = element("div", "pdf-progress");
    this.progressBar = element("div");
    this.progressBar.style.width = "0%";
    this.progress.append(this.progressBar);
    const actions = element("div", "pdf-toolbar");
    this.executeButton = element("button", "pdf-button pdf-button-primary", "Run");
    this.executeButton.type = "button";
    this.executeButton.addEventListener("click", () => this.options.onExecute?.());
    this.cancelButton = element("button", "pdf-button pdf-button-danger", "Cancel");
    this.cancelButton.type = "button";
    this.cancelButton.addEventListener("click", () => this.options.onCancel?.());
    this.exportButton = element("button", "pdf-button", "Export");
    this.exportButton.type = "button";
    this.exportButton.addEventListener("click", () => this.options.onExport?.("native"));
    actions.append(this.executeButton, this.cancelButton, this.exportButton);
    this.artifactList = element("ul", "pdf-artifacts");
    inspector.append(this.status, this.progress, actions, this.artifactList);
    shell.append(toolsPanel, main, inspector);
    this.element.append(shell);
    host.replaceChildren(this.element);
    return this;
  }
  render(state = {}) {
    this.state = state;
    if (!this.element) return;
    const toolId = state.toolId || "merge-pdf";
    try { getTool(toolId); } catch { return; }
    for (const button of this.toolGrid.querySelectorAll(".pdf-tool")) {
      button.setAttribute(
        "aria-selected",
        button.dataset.toolId === toolId ? "true" : "false"
      );
    }
    const status = state.status || "idle";
    this.status.textContent = state.error
      ? "Error: " + state.error.code
      : status[0].toUpperCase() + status.slice(1);
    this.status.className = "pdf-status" +
      (status === "failed" ? " pdf-status-error" :
       status === "succeeded" ? " pdf-status-success" : "");
    const progress = state.progress;
    const percent = progress && progress.total
      ? Math.round(progress.completed / progress.total * 100)
      : status === "succeeded" ? 100 : 0;
    this.progressBar.style.width = percent + "%";
    this.executeButton.disabled = status === "running";
    this.cancelButton.disabled = status !== "running";
    this.exportButton.disabled = !state.artifactCount;
    this.artifactList.replaceChildren();
    for (const source of state.sources || []) {
      this.artifactList.append(element("li", "", source.name));
    }
  }
  async destroy() {
    if (this.host) this.host.replaceChildren();
    this.host = null;
    this.element = null;
    this.previewHost = null;
  }
}
export function createPdfView(options = {}) {
  return new PdfCatalogView(options);
}
