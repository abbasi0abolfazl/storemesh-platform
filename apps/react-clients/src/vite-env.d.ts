/// <reference types="vite/client" />

declare module 'qrcode-generator' {
  interface QRCodeInstance {
    addData(data: string, mode?: 'Numeric' | 'Alphanumeric' | 'Byte' | 'Kanji'): void;
    make(): void;
    createSvgTag(cellSize?: number, margin?: number): string;
    createImgTag(cellSize?: number, margin?: number): string;
  }
  type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
  function qrcode(typeNumber: number, errorCorrectionLevel: ErrorCorrectionLevel): QRCodeInstance;
  export default qrcode;
}
