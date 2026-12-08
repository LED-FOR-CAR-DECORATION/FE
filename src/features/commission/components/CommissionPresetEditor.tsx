"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Loader2,
  Plus,
  Save,
  Settings2,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { request } from "@/api_client/core/request";
import { OpenAPI } from "@/lib/api/client";
import type { ManagementPricingOptionResponse } from "@/api_client/models/ManagementPricingOptionResponse";
import type { ManagementPricingRuleResponse } from "@/api_client/models/ManagementPricingRuleResponse";
import type { ManagementPricingTierResponse } from "@/api_client/models/ManagementPricingTierResponse";
import type { TierRuleConfigResponse } from "@/api_client/models/TierRuleConfigResponse";
import MoneyInput from "@/components/ui/MoneyInput";
import { formatPrice } from "@/lib/currency";
import { commissionErrorMessage } from "../errors";

const control =
  "mt-1 block w-full border-2 border-black bg-gray-50 px-3 py-2 text-xs font-bold text-black placeholder:text-text-muted focus:bg-white disabled:cursor-not-allowed disabled:opacity-60";
const fieldLabel = "block text-[11px] font-black uppercase tracking-wider text-black";

interface TierRuleDraft {
  enabled: boolean;
  includedOptionIds: number[];
  allowCustomerInput: boolean;
  fixedQuantity: number;
  fixedTextValue: string;
}

const blankTier: ManagementPricingTierResponse = {
  tierCode: "",
  tierName: "",
  description: "",
  basePrice: 100000,
  maxRevisions: 1,
  extraRevisionFeePercent: 10,
  isActive: true,
  displayOrder: 1,
  discountPercent: 0,
  includedOptionIds: [],
  triggerOptionIds: [],
  ruleConfigs: [],
};

function optionPriceLabel(option: ManagementPricingOptionResponse, rule: ManagementPricingRuleResponse) {
  const price = option.basePrice ?? 0;
  if (option.modifierType === "BASE_PERCENT") return `+${price.toLocaleString("vi-VN")}% cơ bản`;
  if (option.modifierType === "SUBTOTAL_PERCENT") return `+${price.toLocaleString("vi-VN")}% tạm tính`;
  if (price === 0) return "Mặc định";
  const money = formatPrice(price);
  return rule.selectionType === "QUANTITY" ? `${money} / đơn vị` : `+${money}`;
}

function buildInitialRuleDrafts(
  tier: ManagementPricingTierResponse,
  activeRules: ManagementPricingRuleResponse[],
  isNew: boolean,
): Record<number, TierRuleDraft> {
  const byConfig = new Map<number, TierRuleConfigResponse>(
    (tier.ruleConfigs ?? []).map((rc) => [rc.configId, rc]),
  );
  const legacyIncluded = new Set(tier.includedOptionIds ?? []);
  const hasExplicit = byConfig.size > 0;
  const result: Record<number, TierRuleDraft> = {};

  for (const rule of activeRules) {
    const id = rule.configId;
    if (id === undefined) continue;
    const opts = (rule.options ?? []).filter((o) => o.isActive !== false && o.optionId != null);
    const defaultOptId = opts.find((o) => o.isDefault)?.optionId ?? opts[0]?.optionId;

    if (isNew) {
      const autoEnable =
        rule.dependsOnOptionId == null && rule.selectionType === "SINGLE_SELECT" && Boolean(rule.isRequired);
      result[id] = {
        enabled: autoEnable,
        includedOptionIds: autoEnable && defaultOptId != null ? [defaultOptId] : [],
        allowCustomerInput: rule.selectionType === "QUANTITY" || rule.selectionType === "TEXT_INPUT",
        fixedQuantity: rule.minQuantity ?? 1,
        fixedTextValue: "",
      };
      continue;
    }

    if (hasExplicit) {
      const saved = byConfig.get(id);
      if (saved) {
        result[id] = {
          enabled: saved.enabled,
          includedOptionIds: saved.includedOptionIds ?? [],
          allowCustomerInput: Boolean(saved.allowCustomerInput),
          fixedQuantity: saved.fixedQuantity ?? rule.minQuantity ?? 0,
          fixedTextValue: saved.fixedTextValue ?? "",
        };
      } else {
        result[id] = {
          enabled: false,
          includedOptionIds: [],
          allowCustomerInput: false,
          fixedQuantity: rule.minQuantity ?? 0,
          fixedTextValue: "",
        };
      }
    } else {
      const matched = opts.map((o) => o.optionId!).filter((optId) => legacyIncluded.has(optId));
      result[id] = {
        enabled: matched.length > 0,
        includedOptionIds: matched,
        allowCustomerInput: rule.selectionType === "QUANTITY" || rule.selectionType === "TEXT_INPUT",
        fixedQuantity: rule.minQuantity ?? 0,
        fixedTextValue: "",
      };
    }
  }
  return result;
}

function estimateCustomComparablePrice(
  customBasePrice: number,
  activeRules: ManagementPricingRuleResponse[],
  drafts: Record<number, TierRuleDraft>,
): number {
  let baseBucket = Math.round((customBasePrice || 0) * 100);
  const selectedLines: { rule: ManagementPricingRuleResponse; option: ManagementPricingOptionResponse; qty: number }[] = [];

  for (const rule of activeRules) {
    const id = rule.configId;
    if (id === undefined) continue;
    const d = drafts[id];
    if (!d?.enabled) continue;
    if (rule.selectionType === "SINGLE_SELECT" || rule.selectionType === "MULTI_SELECT") {
      const opts = (rule.options ?? []).filter((o) => o.optionId != null && d.includedOptionIds.includes(o.optionId));
      for (const option of opts) {
        selectedLines.push({ rule, option, qty: 1 });
      }
    } else if (rule.selectionType === "QUANTITY" && !d.allowCustomerInput && d.fixedQuantity > 0) {
      const unitOpt = (rule.options ?? []).find((o) => o.isActive !== false);
      if (unitOpt) {
        selectedLines.push({ rule, option: unitOpt, qty: d.fixedQuantity });
      }
    }
  }

  for (const line of selectedLines) {
    if (line.rule.isBasePrice && (line.option.modifierType ?? "FLAT_ADD") === "FLAT_ADD") {
      baseBucket += Math.round((line.option.basePrice ?? 0) * line.qty * 100);
    }
  }

  let running = baseBucket;
  for (const line of selectedLines) {
    if (line.option.modifierType === "BASE_PERCENT") {
      running += Math.round((baseBucket * (line.option.basePrice ?? 0)) / 100);
    } else if (!line.rule.isBasePrice && (line.option.modifierType ?? "FLAT_ADD") === "FLAT_ADD") {
      running += Math.round((line.option.basePrice ?? 0) * line.qty * 100);
    }
  }

  let finalCents = running;
  for (const line of selectedLines) {
    if (line.option.modifierType === "SUBTOTAL_PERCENT") {
      finalCents += Math.round((running * (line.option.basePrice ?? 0)) / 100);
    }
  }

  return finalCents / 100;
}

export interface CommissionPresetEditorProps {
  selectedTierId: number | null;
  customBasePrice: number;
  rules: ManagementPricingRuleResponse[];
  onSaved: (tierCode?: string) => void;
}

export default function CommissionPresetEditor({
  selectedTierId,
  customBasePrice,
  rules,
  onSaved,
}: CommissionPresetEditorProps) {
  const [draft, setDraft] = useState<ManagementPricingTierResponse>(blankTier);
  const [ruleDrafts, setRuleDrafts] = useState<Record<number, TierRuleDraft>>({});
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);

  const activeRules = useMemo(
    () => rules.filter((r) => r.isActive !== false && r.configId !== undefined),
    [rules],
  );
  const custom = draft.tierCode?.toUpperCase() === "CUSTOM";

  useEffect(() => {
    setError("");
    setNotice("");
    if (selectedTierId == null) {
      setDraft(blankTier);
      setRuleDrafts(buildInitialRuleDrafts(blankTier, activeRules, true));
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    const query = request<{ data: ManagementPricingTierResponse }>(OpenAPI, {
      method: "GET",
      url: "/api/management/commissions/pricing/tiers/{id}",
      path: { id: selectedTierId },
    });
    query
      .then(({ data }) => {
        if (!active) return;
        setDraft(data);
        setRuleDrafts(buildInitialRuleDrafts(data, activeRules, false));
      })
      .catch((failure) => {
        if (active) setError(commissionErrorMessage(failure, "Không tải được gói thiết kế."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      query.cancel();
    };
  }, [selectedTierId, attempt, activeRules]);

  const ruleByOptionId = useMemo(
    () =>
      new Map(
        activeRules.flatMap((r) => (r.options ?? []).map((o) => [o.optionId, r] as const)),
      ),
    [activeRules],
  );

  function isRuleEligibleInTier(
    rule: ManagementPricingRuleResponse,
    visited = new Set<number>(),
  ): boolean {
    if (rule.dependsOnOptionId == null) return true;
    const parentRule = ruleByOptionId.get(rule.dependsOnOptionId);
    if (!parentRule?.configId || visited.has(parentRule.configId)) return false;
    const parentDraft = ruleDrafts[parentRule.configId];
    if (!parentDraft?.enabled) return false;
    if (!parentDraft.includedOptionIds.includes(rule.dependsOnOptionId)) return false;
    return isRuleEligibleInTier(parentRule, new Set([...visited, rule.configId!]));
  }

  function toggleRuleEnabled(rule: ManagementPricingRuleResponse) {
    const id = rule.configId!;
    const activeOpts = (rule.options ?? []).filter((o) => o.isActive !== false && o.optionId != null);
    const defaultOptId = activeOpts.find((o) => o.isDefault)?.optionId ?? activeOpts[0]?.optionId;

    setRuleDrafts((prev) => {
      const current = prev[id] ?? {
        enabled: false,
        includedOptionIds: [],
        allowCustomerInput: rule.selectionType === "QUANTITY" || rule.selectionType === "TEXT_INPUT",
        fixedQuantity: rule.minQuantity ?? 1,
        fixedTextValue: "",
      };
      const nextEnabled = !current.enabled;
      let nextOpts = current.includedOptionIds;
      if (nextEnabled && rule.selectionType === "SINGLE_SELECT" && nextOpts.length === 0 && defaultOptId != null) {
        nextOpts = [defaultOptId];
      }
      if (
        nextEnabled &&
        rule.selectionType === "MULTI_SELECT" &&
        !current.allowCustomerInput &&
        nextOpts.length === 0 &&
        defaultOptId != null
      ) {
        nextOpts = [defaultOptId];
      }
      return {
        ...prev,
        [id]: { ...current, enabled: nextEnabled, includedOptionIds: nextOpts },
      };
    });
  }

  function selectSingleOption(configId: number, optionId: number) {
    setRuleDrafts((prev) => ({
      ...prev,
      [configId]: {
        ...(prev[configId] ?? {
          enabled: true,
          includedOptionIds: [],
          allowCustomerInput: false,
          fixedQuantity: 0,
          fixedTextValue: "",
        }),
        enabled: true,
        includedOptionIds: [optionId],
      },
    }));
  }

  function toggleMultiOption(configId: number, optionId: number) {
    setRuleDrafts((prev) => {
      const current = prev[configId] ?? {
        enabled: true,
        includedOptionIds: [],
        allowCustomerInput: false,
        fixedQuantity: 0,
        fixedTextValue: "",
      };
      const exists = current.includedOptionIds.includes(optionId);
      const nextIds = exists
        ? current.includedOptionIds.filter((x) => x !== optionId)
        : [...current.includedOptionIds, optionId];
      return {
        ...prev,
        [configId]: { ...current, includedOptionIds: nextIds },
      };
    });
  }

  function updateRuleDraft(configId: number, patch: Partial<TierRuleDraft>) {
    setRuleDrafts((prev) => ({
      ...prev,
      [configId]: {
        ...(prev[configId] ?? {
          enabled: true,
          includedOptionIds: [],
          allowCustomerInput: false,
          fixedQuantity: 0,
          fixedTextValue: "",
        }),
        ...patch,
      },
    }));
  }

  const comparableCustomPrice = useMemo(() => {
    if (custom) return draft.basePrice ?? 0;
    const effectiveDrafts: Record<number, TierRuleDraft> = {};
    for (const rule of activeRules) {
      const id = rule.configId!;
      const d = ruleDrafts[id];
      if (d?.enabled && isRuleEligibleInTier(rule)) {
        effectiveDrafts[id] = d;
      }
    }
    return estimateCustomComparablePrice(customBasePrice, activeRules, effectiveDrafts);
  }, [custom, draft.basePrice, activeRules, ruleDrafts, customBasePrice]);

  const savings = Math.max(0, comparableCustomPrice - (draft.basePrice ?? 0));
  const savingsPct =
    comparableCustomPrice > 0 && savings > 0
      ? Math.round((savings / comparableCustomPrice) * 100)
      : 0;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (pending.current || loading) return;

    const tierCode = (draft.tierCode ?? "").trim().toUpperCase();
    if (!tierCode || !(draft.tierName ?? "").trim()) {
      setError("Vui lòng nhập đầy đủ mã gói và tên gói.");
      return;
    }

    const ruleConfigsPayload = custom
      ? undefined
      : activeRules.map((rule) => {
          const id = rule.configId!;
          const d = ruleDrafts[id];
          const eligible = isRuleEligibleInTier(rule);
          const enabled = Boolean(d?.enabled && eligible);
          return {
            configId: id,
            enabled,
            includedOptionIds:
              enabled && (rule.selectionType === "SINGLE_SELECT" || rule.selectionType === "MULTI_SELECT")
                ? d.includedOptionIds
                : [],
            allowCustomerInput: enabled ? Boolean(d?.allowCustomerInput) : false,
            fixedQuantity:
              enabled && rule.selectionType === "QUANTITY" && !d?.allowCustomerInput
                ? d?.fixedQuantity ?? 0
                : null,
            fixedTextValue:
              enabled && rule.selectionType === "TEXT_INPUT" && !d?.allowCustomerInput
                ? (d?.fixedTextValue ?? "").trim() || null
                : null,
          };
        });

    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(OpenAPI, {
        method: "PUT",
        url: "/api/management/commissions/presets",
        mediaType: "application/json",
        body: {
          presets: [
            {
              tierCode,
              tierName: draft.tierName?.trim(),
              description: draft.description,
              basePrice: draft.basePrice,
              discountPercent: 0,
              maxRevisions: draft.maxRevisions,
              extraRevisionFeePercent: draft.extraRevisionFeePercent ?? 10,
              isActive: custom ? true : draft.isActive,
              displayOrder: draft.displayOrder ?? 0,
              triggerOptionIds: [],
              includedOptionIds: custom
                ? []
                : (ruleConfigsPayload ?? []).flatMap((rc) => (rc.enabled ? rc.includedOptionIds ?? [] : [])),
              ...(ruleConfigsPayload ? { ruleConfigs: ruleConfigsPayload } : {}),
            },
          ],
        },
      });
      setNotice(
        selectedTierId == null
          ? `Đã tạo gói "${draft.tierName?.trim()}".`
          : `Đã lưu cấu hình gói "${draft.tierName?.trim()}".`,
      );
      onSaved(tierCode);
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không lưu được gói thiết kế."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      aria-label={selectedTierId == null ? "Tạo gói thiết kế mới" : `Cấu hình ${draft.tierName || "gói"}`}
      className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
    >
      {/* Card Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-primary shadow-[2px_2px_0_0_#000]">
            {selectedTierId == null ? (
              <Plus className="h-4 w-4 text-black" aria-hidden="true" />
            ) : (
              <Settings2 className="h-4 w-4 text-black" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate pt-0.5 text-sm font-black uppercase leading-normal text-black">
              {selectedTierId == null
                ? "Tạo gói thiết kế mới"
                : `${draft.tierName || "Đang tải…"} ${draft.tierCode ? `(${draft.tierCode})` : ""}`}
            </h2>
            <p className="text-[11px] font-medium text-text-muted">
              {custom
                ? "Gói Tùy chỉnh dùng toàn bộ thư viện tiêu chí cho khách tự chọn thông số."
                : "Chọn riêng từng tiêu chí và phương án áp dụng cho gói này."}
            </p>
          </div>
        </div>

        {!custom && !loading && (
          <div className="flex flex-wrap items-center gap-2 border-2 border-black bg-white px-2.5 py-1 text-[11px] font-bold">
            <span className="text-text-muted">
              Giá lẻ:{" "}
              <strong className="font-mono text-black tabular-nums">
                {formatPrice(comparableCustomPrice)}
              </strong>
            </span>
            <span className="text-black/30">|</span>
            <span className="text-text-muted">
              Giá gói:{" "}
              <strong className="font-mono text-primary-ink tabular-nums">
                {formatPrice(draft.basePrice ?? 0)}
              </strong>
            </span>
            {savings > 0 && (
              <span className="border border-black bg-primary px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                Tiết kiệm {savingsPct}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Editor Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {loading ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 border-2 border-dashed border-black/25 bg-gray-50 p-8 text-xs font-black uppercase tracking-wider text-black"
          >
            <Loader2 className="h-4 w-4 animate-spin text-primary-ink" aria-hidden="true" />
            Đang tải cấu hình gói…
          </p>
        ) : (
          <form id="preset-editor-form" onSubmit={save} className="space-y-5 text-xs">
            {/* General Package Info */}
            <fieldset
              disabled={busy || Boolean(selectedTierId && draft.tierId !== selectedTierId)}
              className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <label className={fieldLabel}>
                Mã gói
                <input
                  className={`${control} font-mono uppercase`}
                  required
                  pattern="[A-Za-z][A-Za-z0-9_]{0,49}"
                  readOnly={Boolean(selectedTierId)}
                  placeholder="VD: STANDARD"
                  value={draft.tierCode ?? ""}
                  onChange={(event) => setDraft({ ...draft, tierCode: event.target.value })}
                />
              </label>

              <label className={fieldLabel}>
                Tên gói hiển thị
                <input
                  className={control}
                  required
                  maxLength={255}
                  placeholder="VD: Gói Tiêu Chuẩn"
                  value={draft.tierName ?? ""}
                  onChange={(event) => setDraft({ ...draft, tierName: event.target.value })}
                />
              </label>

              <label className={fieldLabel}>
                {custom ? "Phí nền tối thiểu (VND)" : "Giá trọn gói (VND)"}
                <MoneyInput
                  className={`${control} tabular-nums`}
                  max={9999999999.99}
                  required
                  value={draft.basePrice ?? ""}
                  onValueChange={(next) =>
                    setDraft({ ...draft, basePrice: next === "" ? 0 : Number(next) })
                  }
                />
              </label>

              <label className={fieldLabel}>
                Lượt sửa miễn phí (1–5)
                <input
                  className={`${control} tabular-nums`}
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  required
                  value={draft.maxRevisions ?? 1}
                  onChange={(event) => setDraft({ ...draft, maxRevisions: Number(event.target.value) })}
                />
              </label>

              <label className={fieldLabel}>
                Phí sửa thêm (% giá đơn)
                <input
                  className={`${control} tabular-nums`}
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  required
                  value={draft.extraRevisionFeePercent ?? 10}
                  onChange={(event) =>
                    setDraft({ ...draft, extraRevisionFeePercent: Number(event.target.value) })
                  }
                />
              </label>

              <label className={fieldLabel}>
                Thứ tự hiển thị
                <input
                  className={`${control} tabular-nums`}
                  type="number"
                  min={0}
                  max={999}
                  step={1}
                  value={draft.displayOrder ?? 0}
                  onChange={(event) => setDraft({ ...draft, displayOrder: Number(event.target.value) })}
                />
              </label>

              <label className={`${fieldLabel} sm:col-span-2 lg:col-span-3`}>
                Mô tả ngắn cho khách hàng
                <textarea
                  rows={2}
                  className={control}
                  maxLength={2000}
                  placeholder="Mô tả những gì gói này bao gồm để khách dễ chọn ở Bước 1…"
                  value={draft.description ?? ""}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </label>

              {!custom && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2.5 border-2 border-black bg-[#f7fbf8] px-3 py-2 text-xs font-bold text-black hover:bg-primary/15 sm:col-span-2 lg:col-span-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-primary-ink"
                    checked={draft.isActive !== false}
                    onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })}
                  />
                  Hiển thị và cho khách chọn gói này trên form đặt thiết kế
                </label>
              )}
            </fieldset>

            {/* Per-Tier Criteria Config */}
            {custom ? (
              <div className="border-2 border-black bg-[#f7fbf8] p-4">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary-ink" aria-hidden="true" />
                  <div className="space-y-1 text-xs">
                    <p className="font-black uppercase text-black">Chế độ Gói Tùy chỉnh (CUSTOM)</p>
                    <p className="font-medium text-text-muted">
                      Khi khách chọn gói này, hệ thống sẽ mở toàn bộ tiêu chí đang bật trong{" "}
                      <strong>Thư viện Tiêu chí</strong> để khách tự phối thông số và cộng phụ phí tự động.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 border-t-2 border-black pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-black">
                      Tiêu chí áp dụng riêng cho gói này
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium text-text-muted">
                      Bật tiêu chí và chọn thông số đi kèm trong gói. Tiêu chí bị tắt sẽ mờ và không cho khách chọn khi dùng gói này.
                    </p>
                  </div>
                  <span className="border border-black bg-primary/30 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-black">
                    {activeRules.filter((r) => ruleDrafts[r.configId!]?.enabled && isRuleEligibleInTier(r)).length}/
                    {activeRules.length} tiêu chí bật
                  </span>
                </div>

                <div className="space-y-3">
                  {activeRules.map((rule) => {
                    const id = rule.configId!;
                    const rd = ruleDrafts[id] ?? {
                      enabled: false,
                      includedOptionIds: [],
                      allowCustomerInput: false,
                      fixedQuantity: rule.minQuantity ?? 0,
                      fixedTextValue: "",
                    };
                    const eligible = isRuleEligibleInTier(rule);
                    const effectiveEnabled = rd.enabled && eligible;
                    const activeOptions = (rule.options ?? []).filter(
                      (o) => o.isActive !== false && o.optionId != null,
                    );
                    const parentRule =
                      rule.dependsOnOptionId != null ? ruleByOptionId.get(rule.dependsOnOptionId) : undefined;
                    const parentOption = parentRule?.options?.find(
                      (o) => o.optionId === rule.dependsOnOptionId,
                    );

                    return (
                      <div
                        key={id}
                        className={`border-2 transition-colors ${
                          !eligible
                            ? "border-black/30 bg-gray-100 opacity-65"
                            : effectiveEnabled
                              ? "border-black bg-white shadow-[3px_3px_0_0_#000]"
                              : "border-black/45 bg-gray-50"
                        }`}
                      >
                        {/* Rule Header Toggle */}
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 ${
                            effectiveEnabled ? "border-b-2 border-black bg-[#e9f5ed]" : ""
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black uppercase text-black">{rule.configName}</span>
                              <span className="border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-black">
                                {rule.selectionType === "SINGLE_SELECT"
                                  ? "Chọn 1"
                                  : rule.selectionType === "MULTI_SELECT"
                                    ? "Chọn nhiều"
                                    : rule.selectionType === "QUANTITY"
                                      ? "Nhập số"
                                      : "Nhập chữ"}
                              </span>
                              {!eligible && parentOption && (
                                <span className="inline-flex items-center gap-1 border border-black bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-bold text-black">
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  Chỉ mở khi chọn “{parentOption.optionLabel}”
                                </span>
                              )}
                            </div>
                            {rule.description && (
                              <p className="mt-0.5 text-[11px] font-medium text-text-muted">{rule.description}</p>
                            )}
                          </div>

                          <label
                            className={`inline-flex items-center gap-2 border-2 border-black px-2.5 py-1 text-[11px] font-black uppercase ${
                              !eligible
                                ? "cursor-not-allowed bg-gray-200 text-black/50"
                                : effectiveEnabled
                                  ? "cursor-pointer bg-primary text-black"
                                  : "cursor-pointer bg-white text-black hover:bg-neutral-100"
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={busy || !eligible}
                              checked={effectiveEnabled}
                              onChange={() => toggleRuleEnabled(rule)}
                              className="h-3.5 w-3.5 cursor-pointer accent-primary-ink disabled:cursor-not-allowed"
                            />
                            {effectiveEnabled ? "Đang bật cho gói" : "Không dùng"}
                          </label>
                        </div>

                        {/* Rule Body when Enabled */}
                        {effectiveEnabled && (
                          <div className="space-y-2.5 p-3.5">
                            {rule.selectionType === "SINGLE_SELECT" && (
                              <div className="grid gap-2 sm:grid-cols-2">
                                {activeOptions.map((option) => {
                                  const optId = option.optionId!;
                                  const checked = rd.includedOptionIds.includes(optId);
                                  return (
                                    <label
                                      key={optId}
                                      className={`flex cursor-pointer items-center justify-between gap-2 border-2 px-3 py-2 transition-colors ${
                                        checked
                                          ? "border-primary-ink bg-primary/20 shadow-[2px_2px_0_0_#000]"
                                          : "border-black/35 bg-white hover:border-black hover:bg-gray-50"
                                      }`}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        <input
                                          type="radio"
                                          name={`tier-rule-${id}`}
                                          checked={checked}
                                          onChange={() => selectSingleOption(id, optId)}
                                          className="size-3.5 shrink-0 accent-primary-ink"
                                        />
                                        <span className="truncate font-bold text-black">{option.optionLabel}</span>
                                      </span>
                                      <span className="shrink-0 font-mono text-[11px] font-black text-primary-ink">
                                        {optionPriceLabel(option, rule)}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}

                            {rule.selectionType === "MULTI_SELECT" && (
                              <div className="space-y-2.5">
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {activeOptions.map((option) => {
                                    const optId = option.optionId!;
                                    const checked = rd.includedOptionIds.includes(optId);
                                    return (
                                      <label
                                        key={optId}
                                        className={`flex cursor-pointer items-center justify-between gap-2 border-2 px-3 py-2 transition-colors ${
                                          checked
                                            ? "border-primary-ink bg-primary/20 shadow-[2px_2px_0_0_#000]"
                                            : "border-black/35 bg-white hover:border-black hover:bg-gray-50"
                                        }`}
                                      >
                                        <span className="flex min-w-0 items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleMultiOption(id, optId)}
                                            className="size-3.5 shrink-0 accent-primary-ink"
                                          />
                                          <span className="truncate font-bold text-black">{option.optionLabel}</span>
                                        </span>
                                        <span className="shrink-0 font-mono text-[11px] font-black text-primary-ink">
                                          {optionPriceLabel(option, rule)}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                                <label className="inline-flex cursor-pointer items-center gap-2 border border-black bg-[#f7fbf8] px-2.5 py-1.5 text-[11px] font-bold text-black">
                                  <input
                                    type="checkbox"
                                    checked={rd.allowCustomerInput}
                                    onChange={(e) =>
                                      updateRuleDraft(id, { allowCustomerInput: e.target.checked })
                                    }
                                    className="h-3.5 w-3.5 accent-primary-ink"
                                  />
                                  <UserCheck className="h-3.5 w-3.5 text-primary-ink" aria-hidden="true" />
                                  Cho khách chọn thêm các tùy chọn khác ngoài gói (tính thêm phụ phí)
                                </label>
                              </div>
                            )}

                            {(rule.selectionType === "QUANTITY" || rule.selectionType === "TEXT_INPUT") && (
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap gap-2">
                                  <label
                                    className={`inline-flex cursor-pointer items-center gap-1.5 border-2 px-3 py-1.5 text-[11px] font-black ${
                                      !rd.allowCustomerInput
                                        ? "border-primary-ink bg-primary/20"
                                        : "border-black/40 bg-white"
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`tier-mode-${id}`}
                                      checked={!rd.allowCustomerInput}
                                      onChange={() => updateRuleDraft(id, { allowCustomerInput: false })}
                                      className="size-3.5 accent-primary-ink"
                                    />
                                    Cố định sẵn trong gói
                                  </label>
                                  <label
                                    className={`inline-flex cursor-pointer items-center gap-1.5 border-2 px-3 py-1.5 text-[11px] font-black ${
                                      rd.allowCustomerInput
                                        ? "border-primary-ink bg-primary/20"
                                        : "border-black/40 bg-white"
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`tier-mode-${id}`}
                                      checked={rd.allowCustomerInput}
                                      onChange={() => updateRuleDraft(id, { allowCustomerInput: true })}
                                      className="size-3.5 accent-primary-ink"
                                    />
                                    Mở cho khách tự nhập ở Bước 2
                                  </label>
                                </div>

                                {!rd.allowCustomerInput && rule.selectionType === "QUANTITY" && (
                                  <label className="block max-w-xs text-[11px] font-bold text-black">
                                    Số lượng cố định trong gói ({rule.minQuantity ?? 0}–{rule.maxQuantity ?? 100})
                                    <input
                                      type="number"
                                      required
                                      min={rule.minQuantity ?? 0}
                                      max={rule.maxQuantity ?? 100000}
                                      value={rd.fixedQuantity}
                                      onChange={(e) =>
                                        updateRuleDraft(id, { fixedQuantity: Number(e.target.value) })
                                      }
                                      className={`${control} tabular-nums`}
                                    />
                                  </label>
                                )}

                                {!rd.allowCustomerInput && rule.selectionType === "TEXT_INPUT" && (
                                  <label className="block text-[11px] font-bold text-black">
                                    Giá trị cấu hình sẵn
                                    <input
                                      type="text"
                                      required={Boolean(rule.isRequired)}
                                      maxLength={1000}
                                      placeholder="Nhập giá trị mặc định đi kèm gói…"
                                      value={rd.fixedTextValue}
                                      onChange={(e) =>
                                        updateRuleDraft(id, { fixedTextValue: e.target.value })
                                      }
                                      className={control}
                                    />
                                  </label>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-[#fee2e2] px-3.5 py-2.5 text-xs font-bold text-black"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  {error}
                </span>
                {selectedTierId != null && (
                  <button
                    type="button"
                    className="btn-secondary px-2.5 py-1 text-xs font-black"
                    onClick={() => setAttempt((v) => v + 1)}
                  >
                    Tải lại
                  </button>
                )}
              </div>
            )}

            {notice && (
              <p
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 border-2 border-black bg-primary/30 px-3.5 py-2.5 text-xs font-bold text-black"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-ink" aria-hidden="true" />
                <span>{notice}</span>
              </p>
            )}
          </form>
        )}
      </div>

      {/* Sticky Footer Action */}
      {!loading && (
        <div className="flex shrink-0 items-center justify-end gap-2 border-t-2 border-black bg-[#f7fbf8] px-4 py-3">
          <button
            type="submit"
            form="preset-editor-form"
            disabled={busy}
            className="btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs font-black uppercase"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {busy ? "Đang lưu…" : selectedTierId == null ? "Tạo gói thiết kế" : "Lưu cấu hình gói"}
          </button>
        </div>
      )}
    </section>
  );
}
