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

/** A self-contained PDF with the same QR payload shown in the UI. */
export function buildQrPdf(value: string): string {
  const qr = createQrCode(value);
  const count = qr.getModuleCount();
  const page = 420;
  const margin = 60;
  const cell = (page - margin * 2) / count;
  let content = '1 1 1 rg 0 0 420 420 re f\n0 0 0 rg\n';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (qr.isDark(row, column)) {
        const x = (margin + column * cell).toFixed(2);
        const y = (page - margin - (row + 1) * cell).toFixed(2);
        content += `${x} ${y} ${cell.toFixed(2)} ${cell.toFixed(2)} re f\n`;
      }
    }
  }
  const codeText = value.replace(/[\\()]/g, '').replace(/[^\x20-\x7e]/g, '');
  content += `BT /F1 20 Tf ${(page - codeText.length * 12) / 2} 32 Td (${codeText}) Tj ET\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page} ${page}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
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
