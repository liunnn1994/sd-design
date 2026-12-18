import { copyFile } from 'node:fs/promises';

await copyFile(
  new URL(import.meta.resolve('pdfjs-dist/LICENSE')),
  new URL('../dist/file-previewer/pdf.worker.LICENSE', import.meta.url),
);
await copyFile(
  new URL(import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs')),
  new URL('../dist/file-previewer/pdf.worker.min.mjs', import.meta.url),
);
