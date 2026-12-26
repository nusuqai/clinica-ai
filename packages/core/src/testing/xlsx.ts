import ExcelJS from "exceljs";

/** The sheets of an Excel file, and every text in them. */
export async function readWorkbook(bytes: Buffer) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes as unknown as ArrayBuffer);
  return {
    sheets: book.worksheets.map((s) => s.name),
    text: JSON.stringify(book.worksheets.map((s) => s.getSheetValues())),
  };
}
