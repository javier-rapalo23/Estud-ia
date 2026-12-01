// Se importa la ruta interna para evitar el modo debug de pdf-parse v1 (lee un PDF de prueba al importar).
declare module 'pdf-parse/lib/pdf-parse.js' {
  interface PdfParseResult {
    numpages: number;
    text: string;
    info: unknown;
  }
  function pdfParse(data: Buffer): Promise<PdfParseResult>;
  export default pdfParse;
}
