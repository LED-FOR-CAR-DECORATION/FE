/**
 * "Add a filter rule" model for the endpoint metrics tables. Each rule is one condition on one field;
 * all rules apply together (AND). Rules are turned into the API's query parameters by `rulesToQuery`.
 */
import type { EndpointRangeFilterKey, EndpointRangeFilters } from "@/lib/api/monitoring";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type TextField = { key: "uri"; kind: "text"; label: string; placeholder: string };
type EnumField = { key: "method"; kind: "enum"; label: string; options: readonly string[] };
type NumberField = {
  key: EndpointRangeFilterKey;
  kind: "number";
  label: string;
  unit: string;
  /** Multiplier from the typed value to the API unit (error rate is typed in %, sent as 0–1). */
  scale?: number;
};
export type FilterField = TextField | EnumField | NumberField;
export type FilterFieldKey = FilterField["key"];

export const FILTER_FIELDS: FilterField[] = [
  { key: "uri", kind: "text", label: "Đường dẫn", placeholder: "ví dụ: orders" },
  { key: "method", kind: "enum", label: "Method", options: HTTP_METHODS },
  { key: "Count", kind: "number", label: "Lượt gọi", unit: "" },
  { key: "RequestsPerMinute", kind: "number", label: "Lượt/phút", unit: "" },
  { key: "AvgLatencyMs", kind: "number", label: "Độ trễ TB", unit: "ms" },
  { key: "P50LatencyMs", kind: "number", label: "p50", unit: "ms" },
  { key: "P95LatencyMs", kind: "number", label: "p95", unit: "ms" },
  { key: "P99LatencyMs", kind: "number", label: "p99", unit: "ms" },
  { key: "MaxLatencyMs", kind: "number", label: "Tối đa", unit: "ms" },
  { key: "ClientErrors", kind: "number", label: "Lỗi 4xx", unit: "" },
  { key: "ServerErrors", kind: "number", label: "Lỗi 5xx", unit: "" },
  { key: "ErrorRate", kind: "number", label: "Tỉ lệ lỗi 5xx", unit: "%", scale: 0.01 },
];

export const fieldByKey = (key: FilterFieldKey): FilterField => FILTER_FIELDS.find((f) => f.key === key)!;

/** Text and method can each appear once (the API takes one route text and one method list); numbers can repeat. */
export const isSingleUse = (field: FilterField) => field.kind !== "number";

export type FilterOperator = "contains" | "in" | "gte" | "lte" | "between";

export const OPERATORS: Record<FilterField["kind"], { value: FilterOperator; label: string }[]> = {
  text: [{ value: "contains", label: "chứa" }],
  enum: [{ value: "in", label: "là một trong" }],
  number: [
    { value: "gte", label: "≥ (từ)" },
    { value: "lte", label: "≤ (đến)" },
    { value: "between", label: "trong khoảng" },
  ],
};

export interface FilterRule {
  id: string;
  field: FilterFieldKey;
  operator: FilterOperator;
  /** Text value, or the (first) number as typed. */
  value: string;
  /** Second number for "between". */
  value2: string;
  /** Selected options for the method rule. */
  options: string[];
}

let nextId = 0;
export function newRule(field: FilterFieldKey): FilterRule {
  const kind = fieldByKey(field).kind;
  return { id: `rule-${++nextId}`, field, operator: OPERATORS[kind][0].value, value: "", value2: "", options: [] };
}

/** First field not already used by a single-use rule, so "add rule" never starts with a duplicate. */
export function firstAvailableField(rules: FilterRule[]): FilterFieldKey {
  const used = new Set(rules.map((r) => r.field));
  return (FILTER_FIELDS.find((f) => !isSingleUse(f) || !used.has(f.key)) ?? FILTER_FIELDS[2]).key;
}

const parseNumber = (text: string): number | undefined => {
  if (text.trim() === "") return undefined;
  const n = Number(text.trim().replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Returns an error message for an incomplete or impossible rule set, or "" when it can be applied. */
export function validateRules(rules: FilterRule[]): string {
  for (const rule of rules) {
    const field = fieldByKey(rule.field);
    if (field.kind === "text" && rule.value.trim() === "") return `Nhập nội dung cho điều kiện "${field.label}".`;
    if (field.kind === "enum" && rule.options.length === 0) return `Chọn ít nhất một giá trị cho điều kiện "${field.label}".`;
    if (field.kind === "number") {
      const a = parseNumber(rule.value);
      if (a == null) return `Nhập một số không âm cho điều kiện "${field.label}".`;
      if (rule.operator === "between") {
        const b = parseNumber(rule.value2);
        if (b == null) return `Nhập đủ hai đầu khoảng cho điều kiện "${field.label}".`;
        if (a > b) return `Ở điều kiện "${field.label}", giá trị đầu phải nhỏ hơn hoặc bằng giá trị cuối.`;
      }
    }
  }
  // Several rules on the same number all have to hold, so they must still overlap.
  const ranges = rulesToQuery(rules).ranges;
  for (const [key, range] of Object.entries(ranges)) {
    if (range?.min != null && range.max != null && range.min > range.max) {
      return `Các điều kiện "${fieldByKey(key as EndpointRangeFilterKey).label}" mâu thuẫn nhau, không endpoint nào thỏa cả hai.`;
    }
  }
  return "";
}

/** Combines the rules (AND) into the API filters: the tightest min and max per number field. */
export function rulesToQuery(rules: FilterRule[]): { uri: string; methods: string[]; ranges: EndpointRangeFilters } {
  let uri = "";
  let methods: string[] = [];
  const ranges: EndpointRangeFilters = {};
  for (const rule of rules) {
    const field = fieldByKey(rule.field);
    if (field.kind === "text") uri = rule.value.trim();
    else if (field.kind === "enum") methods = [...rule.options];
    else {
      const scale = field.scale ?? 1;
      const a = parseNumber(rule.value);
      const b = parseNumber(rule.value2);
      const min = rule.operator === "gte" || rule.operator === "between" ? a : undefined;
      const max = rule.operator === "lte" ? a : rule.operator === "between" ? b : undefined;
      const current = ranges[field.key] ?? {};
      if (min != null) current.min = Math.max(current.min ?? -Infinity, min * scale);
      if (max != null) current.max = Math.min(current.max ?? Infinity, max * scale);
      if (current.min != null || current.max != null) ranges[field.key] = current;
    }
  }
  return { uri, methods, ranges };
}

/** Short text for an applied rule's chip, e.g. "p95 ≥ 1000 ms". */
export function describeRule(rule: FilterRule): string {
  const field = fieldByKey(rule.field);
  if (field.kind === "text") return `${field.label} chứa "${rule.value.trim()}"`;
  if (field.kind === "enum") return `${field.label}: ${rule.options.join(", ")}`;
  const unit = field.unit ? ` ${field.unit}` : "";
  if (rule.operator === "between") return `${field.label} ${rule.value}–${rule.value2}${unit}`;
  return `${field.label} ${rule.operator === "gte" ? "≥" : "≤"} ${rule.value}${unit}`;
}
