/** First sheet of an .xlsx, .xls or .csv file as arrays of cells. Runs in the browser. */
export async function readRows(file: Blob & { name: string }): Promise<unknown[][]> {
  // Loaded on demand: the spreadsheet library is large.
  const XLSX = await import("xlsx");
  const bytes = await file.arrayBuffer();
  const csv = file.name.toLowerCase().endsWith(".csv");

  const book = csv
    ? // Decoded here, or Arabic without a byte-order mark comes out garbled.
      // `raw` keeps text as typed, so dates are not guessed as month-first.
      XLSX.read(decode(bytes), { type: "string", raw: true })
    : XLSX.read(bytes);

  const sheet = book.Sheets[book.SheetNames[0]];
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: "" });
}

/** UTF-8, falling back to the Windows Arabic code page that Excel often saves. */
function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1256").decode(bytes);
  }
}
