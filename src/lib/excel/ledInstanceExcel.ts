import * as XLSX from "xlsx";
import type { StockInLedInstanceItemInput } from "@/lib/api/ledInstances";

export interface LedInstanceExcelParseResult {
  fileName: string;
  items: StockInLedInstanceItemInput[];
  errors: string[];
}

const MAC_REGEX = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const SERIAL_MAX_LENGTH = 100;

const SERIAL_HEADER_ALIASES = new Set([
  "serialnumber",
  "serial",
  "sn",
  "soserial",
  "maserial",
]);

const MAC_HEADER_ALIASES = new Set([
  "macaddress",
  "mac",
  "diachimac",
  "mamac",
]);

const MANUFACTURED_AT_ALIASES = new Set([
  "manufacturedat",
  "ngaysanxuat",
  "ngaysx",
  "manufacturedate",
  "mfgdate",
]);

function normalizeHeader(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_-]+/g, "");
}

function normalizeMacAddress(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/-/g, ":");
}

function parseManufacturedAt(
  raw: unknown,
): { value?: string; error?: string } {
  if (raw === null || raw === undefined) return {};

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) {
      return { error: "Ngày sản xuất không hợp lệ." };
    }
    return { value: raw.toISOString() };
  }

  if (typeof raw === "number") {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (!parsed || !parsed.y || !parsed.m || !parsed.d) {
      return { error: "Ngày sản xuất (số Excel) không hợp lệ." };
    }
    const utcDate = new Date(
      Date.UTC(
        parsed.y,
        parsed.m - 1,
        parsed.d,
        parsed.H ?? 0,
        parsed.M ?? 0,
        Math.floor(parsed.S ?? 0),
      ),
    );
    if (Number.isNaN(utcDate.getTime())) {
      return { error: "Ngày sản xuất không hợp lệ." };
    }
    return { value: utcDate.toISOString() };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) return {};

  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T00:00:00Z`
    : trimmed;
  const parsedDate = new Date(isoCandidate);
  if (Number.isNaN(parsedDate.getTime())) {
    return {
      error: `Ngày sản xuất "${trimmed}" không đúng định dạng ISO-8601 hoặc YYYY-MM-DD.`,
    };
  }
  return { value: parsedDate.toISOString() };
}

function isRowEmpty(row: unknown[]): boolean {
  return row.every((cell) => String(cell ?? "").trim() === "");
}

export async function parseLedInstancesExcelFile(
  file: File,
): Promise<LedInstanceExcelParseResult> {
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return {
        fileName: file.name,
        items: [],
        errors: ["File Excel không có trang tính (sheet) nào."],
      };
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      raw: true,
    });

    if (rows.length === 0) {
      return {
        fileName: file.name,
        items: [],
        errors: ["File Excel đang trống."],
      };
    }

    const firstRow = rows[0] ?? [];
    const normalizedFirstRow = firstRow.map(normalizeHeader);
    const serialColByHeader = normalizedFirstRow.findIndex((h) =>
      SERIAL_HEADER_ALIASES.has(h),
    );
    const macColByHeader = normalizedFirstRow.findIndex((h) =>
      MAC_HEADER_ALIASES.has(h),
    );
    const mfgColByHeader = normalizedFirstRow.findIndex((h) =>
      MANUFACTURED_AT_ALIASES.has(h),
    );

    let serialCol = -1;
    let macCol = -1;
    let mfgCol = -1;
    let startRowIndex = 1;

    if (serialColByHeader >= 0 && macColByHeader >= 0) {
      serialCol = serialColByHeader;
      macCol = macColByHeader;
      mfgCol = mfgColByHeader;
      startRowIndex = 1;
    } else if (
      firstRow.length >= 2 &&
      MAC_REGEX.test(normalizeMacAddress(firstRow[1]))
    ) {
      serialCol = 0;
      macCol = 1;
      mfgCol = firstRow.length >= 3 ? 2 : -1;
      startRowIndex = 0;
    } else {
      return {
        fileName: file.name,
        items: [],
        errors: [
          "Không nhận diện được cột dữ liệu. Vui lòng dùng dòng tiêu đề gồm: serialNumber, macAddress (và tùy chọn manufacturedAt).",
        ],
      };
    }

    const items: StockInLedInstanceItemInput[] = [];
    const errors: string[] = [];
    const seenSerials = new Set<string>();
    const seenMacs = new Set<string>();

    for (let i = startRowIndex; i < rows.length; i += 1) {
      const row = rows[i] ?? [];
      if (isRowEmpty(row)) continue;

      const excelRowNumber = i + 1;
      const serial = String(row[serialCol] ?? "").trim();
      const mac = normalizeMacAddress(row[macCol]);

      if (!serial) {
        errors.push(`Dòng ${excelRowNumber}: Thiếu Serial Number.`);
        continue;
      }
      if (serial.length > SERIAL_MAX_LENGTH) {
        errors.push(
          `Dòng ${excelRowNumber}: Serial Number "${serial}" vượt quá ${SERIAL_MAX_LENGTH} ký tự.`,
        );
        continue;
      }

      const serialKey = serial.toUpperCase();
      if (seenSerials.has(serialKey)) {
        errors.push(
          `Dòng ${excelRowNumber}: Serial Number "${serial}" bị trùng lặp trong file.`,
        );
        continue;
      }

      if (!MAC_REGEX.test(mac)) {
        errors.push(
          `Dòng ${excelRowNumber}: Địa chỉ MAC "${String(row[macCol] ?? "").trim()}" không đúng định dạng XX:XX:XX:XX:XX:XX.`,
        );
        continue;
      }
      if (seenMacs.has(mac)) {
        errors.push(
          `Dòng ${excelRowNumber}: Địa chỉ MAC "${mac}" bị trùng lặp trong file.`,
        );
        continue;
      }

      const mfgResult =
        mfgCol >= 0 ? parseManufacturedAt(row[mfgCol]) : { value: undefined };
      if (mfgResult.error) {
        errors.push(`Dòng ${excelRowNumber}: ${mfgResult.error}`);
        continue;
      }

      seenSerials.add(serialKey);
      seenMacs.add(mac);

      const item: StockInLedInstanceItemInput = {
        serialNumber: serial,
        macAddress: mac,
      };
      if (mfgResult.value) {
        item.manufacturedAt = mfgResult.value;
      }
      items.push(item);
    }

    if (items.length === 0 && errors.length === 0) {
      errors.push("File Excel không có dòng dữ liệu thiết bị nào.");
    }

    if (errors.length > 0) {
      return { fileName: file.name, items: [], errors };
    }

    return { fileName: file.name, items, errors: [] };
  } catch (err) {
    return {
      fileName: file.name,
      items: [],
      errors: [
        err instanceof Error
          ? `Không thể đọc file Excel: ${err.message}`
          : "Không thể đọc file Excel. Vui lòng kiểm tra lại định dạng (.xlsx, .xls, .csv).",
      ],
    };
  }
}

/**
 * Hai dòng mẫu: serial gồm kích thước màn hình và ngày sản xuất, MAC ngẫu nhiên theo dải của Espressif, để không
 * trùng với thiết bị đã có khi người dùng điền tiếp trên file mẫu.
 */
export function ledStockInSampleRows(modelName?: string, now = new Date()): string[][] {
  const size = modelName?.match(/(\d+)\s*[x×]\s*(\d+)/i);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const prefix = `LMT-${size ? `${size[1]}X${size[2]}` : "LED"}-${yesterday.replaceAll("-", "")}`;
  const firstDevice = Math.floor(Math.random() * 0xffffff);
  const mac = (offset: number) => {
    const hex = (firstDevice + offset).toString(16).toUpperCase().padStart(6, "0");
    return `D4:8A:FC:${hex.slice(0, 2)}:${hex.slice(2, 4)}:${hex.slice(4)}`;
  };
  return [
    [`${prefix}-0001`, mac(0), `${yesterday}T08:00:00Z`],
    [`${prefix}-0002`, mac(1), ""],
  ];
}

export function downloadLedStockInTemplate(modelName?: string): void {
  const sheetData = [
    ["serialNumber", "macAddress", "manufacturedAt"],
    ...ledStockInSampleRows(modelName),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  worksheet["!cols"] = [{ wch: 26 }, { wch: 22 }, { wch: 24 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "NhapKhoLED");
  XLSX.writeFile(workbook, "mau-nhap-kho-led.xlsx");
}

