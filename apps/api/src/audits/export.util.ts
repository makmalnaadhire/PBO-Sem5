function asciiText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '?');
}

function escapePdfText(value: string): string {
  return asciiText(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(line: string, width = 92): string[] {
  const normalized = asciiText(line);
  if (normalized.length <= width) {
    return [normalized];
  }
  const words = normalized.split(/\s+/);
  const result: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > width) {
      if (current) {
        result.push(current);
        current = '';
      }
      for (let index = 0; index < word.length; index += width) {
        result.push(word.slice(index, index + width));
      }
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > width) {
      result.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) {
    result.push(current);
  }
  return result;
}

export function buildPdf(lines: string[]): Buffer {
  const wrapped = lines.flatMap((line) =>
    line === '' ? [''] : wrapLine(line),
  );
  const linesPerPage = 44;
  const pages: string[][] = [];
  for (let index = 0; index < wrapped.length; index += linesPerPage) {
    pages.push(wrapped.slice(index, index + linesPerPage));
  }
  if (pages.length === 0) {
    pages.push(['']);
  }

  const objects: string[] = [];
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = pages
    .map((_, index) => `${4 + index * 2} 0 R`)
    .join(' ');
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  );

  pages.forEach((pageLines, pageIndex) => {
    const pageObjectNumber = 4 + pageIndex * 2;
    const contentObjectNumber = pageObjectNumber + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`,
    );
    const commands = pageLines
      .map((line, lineIndex) => {
        const y = 790 - lineIndex * 17;
        return `BT /F1 11 Tf 1 0 0 1 50 ${y} Tm (${escapePdfText(line)}) Tj ET`;
      })
      .join('\n');
    objects.push(
      `<< /Length ${Buffer.byteLength(commands, 'utf8')} >>\nstream\n${commands}\nendstream`,
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv(
  rows: Array<Array<string | number | null | undefined>>,
): Buffer {
  const body = rows
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
  return Buffer.from(`${body}\r\n`, 'utf8');
}
