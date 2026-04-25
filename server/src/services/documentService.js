import { PDFParse } from "pdf-parse";

const MAX_ANALYSIS_CHARS = 14000;

export async function prepareFileForAnalysis(file) {
  if (file.mimetype === "application/pdf") {
    let parser;
    try {
      parser = new PDFParse({ data: file.buffer });
      const parsed = await parser.getText();
      return {
        text: parsed.text.slice(0, MAX_ANALYSIS_CHARS),
        imageDataUrl: ""
      };
    } catch {
      return { text: "", imageDataUrl: "" };
    } finally {
      await parser?.destroy();
    }
  }

  if (file.mimetype.startsWith("image/")) {
    return {
      text: "",
      imageDataUrl: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`
    };
  }

  return { text: "", imageDataUrl: "" };
}
