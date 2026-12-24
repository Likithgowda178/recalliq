import { MAX_FILE_BYTES } from "@/features/data-transfer/import-fields";

type ReadResult = { ok: true; text: string } | { ok: false; error: string };

/** Reads the chosen file as text, or explains why it cannot be used. */
export async function readCsvFile(file: Blob): Promise<ReadResult> {
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      error: "The file is larger than 1 MB. Split it into smaller files.",
    };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Excel workbooks are zip archives, which start with "PK".
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03) {
    return {
      ok: false,
      error: "This is an Excel workbook. In Excel, save it as CSV UTF-8 first.",
    };
  }
  try {
    const isUtf16 = bytes[0] === 0xff && bytes[1] === 0xfe;
    const text = new TextDecoder(isUtf16 ? "utf-16le" : "utf-8", {
      fatal: true,
    }).decode(bytes);
    return { ok: true, text };
  } catch {
    return {
      ok: false,
      error:
        "The file uses an unknown text encoding. Save it as CSV UTF-8 and try again.",
    };
  }
}
