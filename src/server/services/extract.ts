import { inflateRawSync } from "node:zlib";
import type { Layout } from "../engines/resume-parser";
import { AppError } from "./errors";

/** Turns an uploaded file into text plus what its layout looks like to software. */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_CHARS = 60_000;

type Run = { text: string; x: number; y: number; width: number; size: number };

/**
 * Rebuilds lines from positioned text. A second column gives itself away by its left edge: many lines
 * start at the same place well inside the page, while almost nothing runs across that edge.
 */
export function layoutPage(runs: Run[], pageWidth: number): { lines: string[]; columns: number } {
  const rows: Run[][] = [];
  for (const r of runs.filter((x) => x.text.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - r.y) <= Math.max(2, r.size * 0.4)) row.push(r);
    else rows.push([r]);
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x);

  /** True when a line runs across x, or has only a word space there. */
  const spans = (row: Run[], x: number) => {
    if (row.some((r) => r.x < x - 4 && r.x + r.width > x + 4)) return true;
    const before = row.filter((r) => r.x < x).at(-1);
    const after = row.find((r) => r.x >= x);
    return Boolean(before && after && after.x - (before.x + before.width) < before.size * 0.5);
  };
  let gutter = 0;
  const edges = [...new Set(rows.flatMap((row) => row.map((r) => Math.round(r.x))))].filter((x) => x > pageWidth * 0.22 && x < pageWidth * 0.75).sort((a, b) => a - b);
  for (const edge of edges) {
    const x = edge - 3;
    const right = rows.filter((row) => {
      const first = row.find((r) => r.x >= x);
      // Bullets sit a little further in than the headings above them.
      if (!first || first.x > edge + pageWidth * 0.09) return false;
      // Right-aligned dates and short table cells line up too, so each line has to carry real text.
      const text = row.filter((r) => r.x >= x).map((r) => r.text).join(" ").trim();
      return text.split(/\s+/).length >= 3 && !/^\W*(?:\w+\.?\s+)?(?:19|20)\d{2}\b/.test(text);
    });
    const left = rows.filter((row) => row[0].x < x && !spans(row, x));
    const across = rows.filter((row) => spans(row, x));
    const aligned = rows.filter((row) => row.some((r) => Math.abs(r.x - edge) <= 2)).length;
    if (aligned >= 3 && right.length >= 5 && left.length >= 4 && across.length / rows.length < 0.3) {
      gutter = x;
      break;
    }
  }
  const join = (row: Run[]) => {
    let out = "";
    let end = -Infinity;
    for (const r of row) {
      const gap = r.x - end;
      if (out) out += gap > r.size * 2.5 ? "    " : gap > r.size * 0.15 && !/\s$/.test(out) && !/^\s/.test(r.text) ? " " : "";
      out += r.text;
      end = r.x + r.width;
    }
    return out.replace(/\s+$/, "");
  };
  if (!gutter) return { lines: lines(rows, join), columns: 1 };
  // Read each column top to bottom, so the text makes sense here even though many parsers won't do this.
  // Lines that run the full width, such as the name and contact details, stay whole.
  const left = rows.map((r) => (spans(r, gutter) ? r : r.filter((x) => x.x < gutter))).filter((r) => r.length);
  const right = rows.filter((r) => !spans(r, gutter)).map((r) => r.filter((x) => x.x >= gutter)).filter((r) => r.length);
  return { lines: [...lines(left, join), ...lines(right, join)], columns: 2 };
}

const GLYPH = /^\s*[•◦▪▫●○■□‣⁃∙·*\-–—➢➤✓✔❖◆]\s*\S/;

/**
 * Some exporters draw bullet dots as shapes, so they never reach the text. When a column has no dots at all,
 * indented lines get one back, unless the line is only the wrapped end of the one above.
 */
function lines(rows: Run[][], join: (row: Run[]) => string): string[] {
  const text = rows.map(join);
  if (rows.length < 4 || text.some((t) => GLYPH.test(t))) return text;
  const starts = rows.map((r) => r[0].x);
  const base = Math.min(...starts);
  const end = (r: Run[]) => r[r.length - 1].x + r[r.length - 1].width;
  const edge = Math.max(...rows.map(end));
  const indented = (i: number) => i >= 0 && starts[i] - base > 8 && starts[i] - base < 60;
  return text.map((t, i) => {
    if (!indented(i)) return t;
    if (indented(i - 1)) {
      const first = rows[i][0];
      const word = first.text.trim().split(/\s/)[0].length * (first.width / Math.max(1, first.text.length));
      // The first word didn't fit on the line above, so this line continues it. The true edge is a little
      // beyond the longest line, which only matters for a capital: that is more often a new bullet.
      const slack = /^\s*[A-Z]/.test(first.text) ? 1.2 : -0.6;
      if (end(rows[i - 1]) + word > edge + first.size * slack) return t;
    }
    return `• ${t}`;
  });
}

async function fromPdf(bytes: Uint8Array): Promise<{ text: string; layout: Layout }> {
  const { getDocumentProxy, getResolvedPDFJS } = await import("unpdf");
  const [pdf, pdfjs] = await Promise.all([getDocumentProxy(bytes), getResolvedPDFJS()]);
  if (pdf.numPages > 12) throw new AppError("That file has more than 12 pages. Upload just your resume.");
  const lines: string[] = [];
  let columns = 1;
  let images = 0;
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    const runs = content.items.flatMap((i) =>
      "str" in i ? [{ text: i.str, x: i.transform[4], y: i.transform[5], width: i.width, size: Math.abs(i.transform[3]) || i.height || 10 }] : [],
    );
    const { width } = page.getViewport({ scale: 1 });
    const laid = layoutPage(runs, width);
    lines.push(...laid.lines);
    columns = Math.max(columns, laid.columns);
    const ops = await page.getOperatorList();
    images += ops.fnArray.filter((f: number) => f === pdfjs.OPS.paintImageXObject || f === pdfjs.OPS.paintInlineImageXObject).length;
  }
  const text = lines.join("\n");
  const scanned = text.replace(/\s/g, "").length < 40 * pdf.numPages;
  return { text, layout: { format: "pdf", pages: pdf.numPages, columns, tables: false, images: scanned ? 0 : images, scanned } };
}

const MAX_UNZIPPED = 40 * 1024 * 1024;

/**
 * A Word file is a zip, and a few kilobytes of zip can unpack to gigabytes. This unpacks each part with a
 * hard ceiling first, because the sizes written in the file can't be trusted.
 */
function refuseZipBomb(bytes: Uint8Array) {
  const zip = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let budget = MAX_UNZIPPED;
  let parts = 0;
  for (let at = zip.indexOf("PK\x01\x02", 0, "latin1"); at >= 0 && at + 46 <= zip.length; at = zip.indexOf("PK\x01\x02", at + 46, "latin1")) {
    const deflated = zip.readUInt16LE(at + 10) === 8;
    const size = zip.readUInt32LE(at + 20);
    const local = zip.readUInt32LE(at + 42);
    if (++parts > 2000) throw new AppError("That Word file has too many parts. Export it as a PDF.", 413);
    if (local + 30 > zip.length || zip.readUInt32LE(local) !== 0x04034b50) continue;
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    try {
      budget -= deflated ? inflateRawSync(zip.subarray(start, start + size), { maxOutputLength: Math.max(1, budget) }).length : size;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ERR_BUFFER_TOO_LARGE") throw err;
      budget = -1;
    }
    if (budget < 0) throw new AppError("That Word file is too large once opened. Remove big images or export it as a PDF.", 413);
  }
}

async function fromDocx(bytes: Uint8Array): Promise<{ text: string; layout: Layout }> {
  refuseZipBomb(bytes);
  const mammoth = (await import("mammoth")).default;
  const { value: html } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) });
  const { htmlToText } = await import("../engines/text");
  const cells = html.replace(/<\/td>\s*<td/gi, "</td> | <td");
  const text = htmlToText(cells.replace(/<img[^>]*>/gi, ""));
  const words = text.split(/\s+/).length;
  return {
    text,
    // Word files carry no page count, so it is estimated at 550 words a page.
    layout: { format: "docx", pages: Math.max(1, Math.ceil(words / 550)), columns: 1, tables: /<table/i.test(html), images: (html.match(/<img/gi) ?? []).length, scanned: words < 20 },
  };
}

export function fromText(text: string): { text: string; layout: Layout } {
  const words = text.split(/\s+/).filter(Boolean).length;
  return { text, layout: { format: "text", pages: Math.max(1, Math.ceil(words / 550)), columns: 1, tables: false, images: 0, scanned: false } };
}

export async function extractResume(file: { name: string; bytes: Uint8Array }) {
  if (file.bytes.length > MAX_UPLOAD_BYTES) throw new AppError("That file is over 5 MB. Export a smaller PDF.", 413);
  // Checked by content: a renamed file keeps its real signature.
  const head = Buffer.from(file.bytes.subarray(0, 8)).toString("latin1");
  let out: { text: string; layout: Layout };
  try {
    if (head.startsWith("%PDF")) out = await fromPdf(file.bytes);
    else if (head.startsWith("PK\u0003\u0004")) out = await fromDocx(file.bytes);
    else if (/\.(txt|md)$/i.test(file.name)) out = fromText(new TextDecoder().decode(file.bytes));
    else throw new AppError("Use a PDF, a Word file (.docx) or plain text. Older .doc files need saving as .docx first.", 415);
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.warn("[resume] could not read upload:", err instanceof Error ? err.message : err);
    throw new AppError("That file couldn't be opened. It may be damaged or password protected.", 422);
  }
  return { ...out, text: out.text.replaceAll("\u0000", "").slice(0, MAX_CHARS) };
}
