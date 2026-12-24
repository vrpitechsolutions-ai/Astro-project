export interface PdfSummaryItem {
  label: string;
  value: string;
}

export interface PdfTableColumn {
  header: string;
  widthRatio: number;
  align?: 'left' | 'right';
}

export interface PdfReportOptions {
  title: string;
  subtitle?: string;
  generatedAt?: string;
  summary?: PdfSummaryItem[];
  columns: PdfTableColumn[];
  rows: Array<Array<string | number>>;
  totalsRow?: Array<string | number>;
  note?: string;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const BOTTOM_LIMIT = 64;

function sanitizePdfText(input: string | number): string {
  return String(input ?? '')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function fitTextToWidth(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  if (maxChars <= 3) return text.slice(0, Math.max(0, maxChars));
  return `${text.slice(0, maxChars - 3)}...`;
}

function estimateTextWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.52;
}

function buildPageStreams(options: PdfReportOptions): string[] {
  const generatedLabel =
    options.generatedAt ??
    `Generated: ${new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`;

  const totalRatio =
    options.columns.reduce((sum, col) => sum + col.widthRatio, 0) || 1;
  const colRects = options.columns.reduce<
    Array<{ x: number; width: number; align: 'left' | 'right'; header: string }>
  >((acc, col) => {
    const prev = acc[acc.length - 1];
    const x = prev ? prev.x + prev.width : MARGIN_X;
    const width = (col.widthRatio / totalRatio) * CONTENT_WIDTH;
    acc.push({
      x,
      width,
      align: col.align ?? 'left',
      header: col.header,
    });
    return acc;
  }, []);

  const pages: string[][] = [];
  let cmds: string[] = [];
  let y = PAGE_HEIGHT - 44;

  const drawText = (
    text: string,
    x: number,
    baselineY: number,
    font: 'F1' | 'F2',
    size: number,
    rgb: [number, number, number] = [0.125, 0.106, 0.075],
  ) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${sanitizePdfText(text)}) Tj ET`,
    );
  };

  const drawRect = (
    x: number,
    bottomY: number,
    width: number,
    height: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
  ) => {
    if (fillRgb && strokeRgb) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.7 w ${x.toFixed(2)} ${bottomY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re B`,
      );
    } else if (fillRgb) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x.toFixed(2)} ${bottomY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f`,
      );
    } else if (strokeRgb) {
      cmds.push(
        `${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.7 w ${x.toFixed(2)} ${bottomY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re S`,
      );
    }
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeRgb: [number, number, number] = [0.89, 0.86, 0.79],
    lineWidth = 0.7,
  ) => {
    cmds.push(
      `${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG ${lineWidth} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
    );
  };

  const drawTableHeader = () => {
    const headerHeight = 24;
    const boxBottom = y - headerHeight;
    drawRect(MARGIN_X, boxBottom, CONTENT_WIDTH, headerHeight, [0.953, 0.933, 0.886]);
    drawLine(MARGIN_X, boxBottom, MARGIN_X + CONTENT_WIDTH, boxBottom, [0.83, 0.78, 0.69], 0.8);

    const textY = boxBottom + 8;
    for (const col of colRects) {
      const safeHeader = sanitizePdfText(col.header);
      const maxChars = Math.max(4, Math.floor((col.width - 12) / 5.1));
      const label = fitTextToWidth(safeHeader, maxChars);
      const textX =
        col.align === 'right'
          ? Math.max(col.x + 6, col.x + col.width - 8 - estimateTextWidth(label, 9))
          : col.x + 8;
      drawText(label, textX, textY, 'F2', 9, [0.31, 0.28, 0.23]);
    }
    y = boxBottom;
  };

  const drawHeader = (isFirstPage: boolean) => {
    drawRect(MARGIN_X, PAGE_HEIGHT - 28, CONTENT_WIDTH, 3, [0.788, 0.588, 0.047]);

    drawText(`AstroConnect - ${options.title}`, MARGIN_X, y, 'F2', 15, [0.125, 0.106, 0.075]);
    const genW = estimateTextWidth(sanitizePdfText(generatedLabel), 8.5);
    drawText(generatedLabel, MARGIN_X + CONTENT_WIDTH - genW, y + 2, 'F1', 8.5, [0.42, 0.39, 0.33]);
    y -= 16;

    if (options.subtitle) {
      drawText(options.subtitle, MARGIN_X, y, 'F1', 9.5, [0.35, 0.32, 0.26]);
      y -= 14;
    }

    drawLine(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y, [0.89, 0.85, 0.77], 0.9);
    y -= 14;

    if (isFirstPage && options.summary && options.summary.length > 0) {
      const boxHeight = 44;
      const boxBottom = y - boxHeight;
      drawRect(
        MARGIN_X,
        boxBottom,
        CONTENT_WIDTH,
        boxHeight,
        [0.98, 0.969, 0.941],
        [0.89, 0.85, 0.77],
      );

      const cellWidth = CONTENT_WIDTH / options.summary.length;
      options.summary.forEach((item, idx) => {
        const cellX = MARGIN_X + idx * cellWidth + 12;
        drawText(item.label, cellX, boxBottom + 27, 'F1', 8.5, [0.42, 0.39, 0.33]);
        drawText(item.value, cellX, boxBottom + 11, 'F2', 11, [0.125, 0.106, 0.075]);
      });

      y = boxBottom - 14;
    }

    drawTableHeader();
  };

  const startNewPage = () => {
    pages.push(cmds);
    cmds = [];
    y = PAGE_HEIGHT - 44;
    drawHeader(false);
  };

  drawHeader(true);

  const drawRow = (cells: Array<string | number>, isTotal = false) => {
    const rowHeight = 23;
    if (y - rowHeight < BOTTOM_LIMIT) {
      startNewPage();
    }

    const rowBottom = y - rowHeight;
    if (isTotal) {
      drawRect(MARGIN_X, rowBottom, CONTENT_WIDTH, rowHeight, [0.98, 0.969, 0.941]);
      drawLine(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y, [0.78, 0.72, 0.6], 0.9);
    }

    const font: 'F1' | 'F2' = isTotal ? 'F2' : 'F1';
    const textY = rowBottom + 7.5;

    colRects.forEach((col, index) => {
      const raw = sanitizePdfText(cells[index] ?? '');
      const maxChars = Math.max(4, Math.floor((col.width - 14) / 4.8));
      const label = fitTextToWidth(raw, maxChars);
      const textX =
        col.align === 'right'
          ? Math.max(col.x + 6, col.x + col.width - 8 - estimateTextWidth(label, 9))
          : col.x + 8;
      drawText(label, textX, textY, font, 9, [0.15, 0.13, 0.1]);
    });

    drawLine(
      MARGIN_X,
      rowBottom,
      MARGIN_X + CONTENT_WIDTH,
      rowBottom,
      isTotal ? [0.78, 0.72, 0.6] : [0.92, 0.9, 0.85],
      isTotal ? 0.9 : 0.5,
    );
    y = rowBottom;
  };

  for (const row of options.rows) {
    drawRow(row, false);
  }

  if (options.totalsRow) {
    drawRow(options.totalsRow, true);
  }

  if (options.note) {
    if (y - 24 < BOTTOM_LIMIT) {
      startNewPage();
    }
    y -= 18;
    drawText(options.note, MARGIN_X, y, 'F1', 8.5, [0.42, 0.39, 0.33]);
  }

  pages.push(cmds);

  const totalPages = pages.length;
  return pages.map((pageCmds, index) => {
    const footer = `Page ${index + 1} of ${totalPages}`;
    const footerW = estimateTextWidth(footer, 8);
    const footerCmd = `BT /F1 8 Tf 0.48 0.45 0.39 rg 1 0 0 1 ${(PAGE_WIDTH - MARGIN_X - footerW).toFixed(2)} 28.00 Tm (${footer}) Tj ET`;
    return [...pageCmds, footerCmd].join('\n');
  });
}

export function buildPdfBytes(options: PdfReportOptions): Uint8Array {
  const encoder = new TextEncoder();
  const pageStreams = buildPageStreams(options);
  const objects: string[] = [];

  const pageObjectIds: number[] = [];
  const nextObjIdBase = 5;

  pageStreams.forEach((_, index) => {
    pageObjectIds.push(nextObjIdBase + index * 2);
  });

  // 1: Catalog
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  // 2: Pages
  objects.push(
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`,
  );
  // 3: Regular Font
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  // 4: Bold Font
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  pageStreams.forEach((streamContent, index) => {
    const contentObjId = nextObjIdBase + index * 2 + 1;
    const streamByteLen = encoder.encode(streamContent).length;

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`,
    );
    objects.push(
      `<< /Length ${streamByteLen} >>\nstream\n${streamContent}\nendstream`,
    );
  });

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteOffset = 0;

  const pushStr = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushStr('%PDF-1.4\n');

  objects.forEach((body, index) => {
    offsets.push(byteOffset);
    pushStr(`${index + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  const result = new Uint8Array(byteOffset);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}

export function downloadPdf(filename: string, options: PdfReportOptions): void {
  const bytes = buildPdfBytes(options);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
