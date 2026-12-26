/**
 * Nguồn duy nhất cho cách viết tiền: `699.000 VND`; chỉ khi có phần lẻ mới thêm đủ 2 chữ số: `1.234.567,89 VND`.
 * Không tự ghép "VND" hay rút gọn (k, tr, tỷ) ở nơi khác.
 */
export const CURRENCY = "VND";

/** Giới hạn của backend: `@Digits(integer = 10, fraction = 2)`. */
const MAX_INTEGER_DIGITS = 10;

/** Số tiền theo kiểu Việt Nam, không kèm đơn vị. */
export function formatAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100 || 0; // `|| 0` để không in "-0"
  const decimals = Number.isInteger(rounded) ? 0 : 2;
  return rounded.toLocaleString("vi-VN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatPrice(price: number | null | undefined): string {
  const value = Number(price ?? 0);
  return `${formatAmount(Number.isFinite(value) ? value : 0)} ${CURRENCY}`;
}

/** Giá bán của sản phẩm: 0 hiện "Miễn phí". Doanh thu, tổng báo cáo và số tiền được giảm vẫn dùng `formatPrice`. */
export function formatProductPrice(price: number | null | undefined): string {
  return price === 0 ? "Miễn phí" : formatPrice(price);
}

const groupThousands = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * Chữ người dùng đang gõ trong ô tiền → chữ hiển thị. Dấu chấm do ô tự chèn (nên bị bỏ rồi chèn lại),
 * dấu phẩy là phần thập phân. Giữ nguyên dấu phẩy cuối để gõ tiếp được.
 */
export function formatAmountInput(text: string, decimals = 2): string {
  const cleaned = text.replace(/[^\d,]/g, "");
  const comma = decimals > 0 ? cleaned.indexOf(",") : -1;
  let integer = (comma < 0 ? cleaned : cleaned.slice(0, comma)).replace(/,/g, "");
  integer = integer.replace(/^0+(?=\d)/, "").slice(0, MAX_INTEGER_DIGITS);
  if (comma < 0) return groupThousands(integer);
  const fraction = cleaned.slice(comma + 1).replace(/,/g, "").slice(0, decimals);
  return `${groupThousands(integer || "0")},${fraction}`;
}

/** Chữ hiển thị → giá trị gửi đi, dạng số chuẩn: "1.234.567,89" → "1234567.89". Ô trống trả "". */
export function parseAmountInput(display: string): string {
  return display.replace(/\./g, "").replace(",", ".").replace(/\.$/, "");
}

/** Giá trị số (state, dữ liệu API) → chữ hiển thị trong ô tiền. */
export function amountToInput(value: number | string | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  const factor = 10 ** decimals;
  return formatAmountInput(String(Math.round(Math.abs(number) * factor) / factor).replace(".", ","), decimals);
}

/**
 * Chuỗi được dán từ nơi khác. Số kiểu máy ("149000.00") hay kiểu Anh ("1,500,000.50") được đổi sang kiểu Việt Nam;
 * còn lại coi như đã là kiểu Việt Nam.
 */
export function pastedAmountToInput(text: string, decimals = 2): string {
  const compact = text.replace(/[^\d.,]/g, "");
  if (/^\d+\.\d{1,2}$/.test(compact) || /^\d{1,3}(,\d{3}){2,}(\.\d{1,2})?$|^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(compact)) {
    return amountToInput(compact.replace(/,/g, ""), decimals);
  }
  return formatAmountInput(compact, decimals);
}
