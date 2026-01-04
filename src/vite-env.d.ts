/// <reference types="vite/client" />

declare module 'brotli/decompress' {
  function decompress(buffer: Uint8Array): Uint8Array;
  export = decompress;
}

declare module 'pdfkit' {
  interface PDFDocument {
    splitTextToSize(text: string, maxWidth: number): string[];
  }
}

declare module 'pdfkit/js/pdfkit.standalone.js' {
  import PDFDocument from 'pdfkit';
  export = PDFDocument;
}

