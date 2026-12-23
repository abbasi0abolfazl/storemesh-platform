import qrcode from 'qrcode-generator';

export function createQrCode(value: string) {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  return qr;
}

export function qrMatrix(value: string): string[] {
  const qr = createQrCode(value);
  const count = qr.getModuleCount();
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: count }, (_, column) => qr.isDark(row, column) ? '1' : '0').join(''),
  );
}

export interface QrPdfOptions {
  kind?: 'user' | 'container';
  label?: string;
}

/** A self-contained PDF with the same QR payload shown in the UI. */
export function buildQrPdf(value: string, options: QrPdfOptions = {}): string {
  const qr = createQrCode(value);
  const count = qr.getModuleCount();
  const isUser = options.kind === 'user';
  const width = 420;
  const height = isUser ? 520 : 420;
  const rawLabel = (options.label ?? (isUser || value.startsWith('SMB-') ? '' : value))
    .replace(/[\\()]/g, '')
    .replace(/[^\x20-\x7e]/g, '')
    .trim();

  let content = `1 1 1 rg 0 0 ${width} ${height} re f\n`;

  if (isUser) {
    // Card frame matching OperatorQrCard (#0f382f header + crisp border)
    content += '0.059 0.22 0.184 RG 2 w 30 30 360 460 re S\n';
    content += '0.059 0.22 0.184 rg 30 415 360 75 re f\n';
    const title = 'OPERATOR LOGIN';
    const subtitle = 'TStock Terminal';
    content += `BT /F1 18 Tf ${(width - title.length * 10.5) / 2} 458 Td 1 1 1 rg (${title}) Tj ET\n`;
    content += `BT /F1 13 Tf ${(width - subtitle.length * 7) / 2} 433 Td 0.776 0.643 0.361 rg (${subtitle}) Tj ET\n`;
  }

  const qrSize = isUser ? 236 : 292;
  const qrX = (width - qrSize) / 2;
  const qrY = isUser ? 148 : 88;
  const cell = qrSize / count;
  content += '0 0 0 rg\n';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (qr.isDark(row, column)) {
        const x = (qrX + column * cell).toFixed(2);
        const y = (qrY + qrSize - (row + 1) * cell).toFixed(2);
        content += `${x} ${y} ${cell.toFixed(2)} ${cell.toFixed(2)} re f\n`;
      }
    }
  }

  if (rawLabel) {
    const fontSize = rawLabel.length > 18 ? 16 : isUser ? 24 : 20;
    const textWidth = rawLabel.length * (fontSize * 0.56);
    const textX = Math.max(40, (width - textWidth) / 2);
    if (isUser) {
      content += '0.902 0.957 0.933 rg 66 56 288 48 re f\n';
      content += `BT /F1 ${fontSize} Tf ${textX.toFixed(2)} 72 Td 0.094 0.188 0.165 rg (${rawLabel}) Tj ET\n`;
    } else {
      content += `BT /F1 ${fontSize} Tf ${textX.toFixed(2)} 34 Td 0.094 0.188 0.165 rg (${rawLabel}) Tj ET\n`;
    }
  }

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  return `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}
