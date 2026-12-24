"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  Layers,
  Receipt,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { formatPrice } from "@/lib/currency";
import type { PublicCommissionPricingResponse } from "@/api_client/models/PublicCommissionPricingResponse";
import type { PricingRuleResponse } from "@/api_client/models/PricingRuleResponse";
import type { PricingOptionResponse } from "@/api_client/models/PricingOptionResponse";
import { loadSession } from "@/lib/auth/session";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGallery } from "@/features/character/context/GalleryContext";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";
import { commissionPricingLabel } from "../localization";
import { isViewportHeightLocked } from "@/hooks/useAdaptiveListRows";
import { getCommissionPricing, submitCommission, uploadCommissionReference } from "../services/customer-commission.api";
import { saveCommissionDraft, takeCommissionDraft } from "../guestDraft";
import { CommissionBrief } from "./FixedCommissionSteps";
import ConsentCheckbox, { PolicyLink } from "@/components/ui/ConsentCheckbox";
import { ROUTES, loginPath } from "@/config/routes";
import { SUBMIT_NAVIGATION_FALLBACK_MS, SUBMIT_SLOW_NOTICE_MS, commissionSubmitDestination } from "../submitNavigation";

type Rule = PricingRuleResponse & {
  configId: number;
};

type WizardStep = 1 | 2 | 3;

const CONTROL_CLASS =
  "mt-1 h-9 w-full border-2 border-black bg-gray-50 px-2.5 text-xs font-semibold text-text-main transition-colors focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60";

const REFERENCE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function optionLabel(option: PricingOptionResponse): string {
  return commissionPricingLabel((option.optionLabel ?? "").replace(/\s*\(\+\d+(?:[.,]\d+)?%\s+(?:Base|Subtotal)\)\s*$/i, ""));
}

/** Rule key of the per-frame QUANTITY rule (frame count of an animated design). */
const FRAME_COUNT_RULE_KEY = "FRAME_RANGE";

function quantityUnitLabel(rule: Rule): string {
  return rule.ruleKey === FRAME_COUNT_RULE_KEY ? "khung hình" : "đơn vị";
}

/** The frame count shows its whole range; other quantities keep their "minimum" hint. */
function quantityRangeText(rule: Rule): string | undefined {
  if (rule.ruleKey === FRAME_COUNT_RULE_KEY && rule.minQuantity != null && rule.maxQuantity != null) {
    return `Từ ${rule.minQuantity} đến ${rule.maxQuantity}`;
  }
  return rule.minQuantity != null ? `Tối thiểu ${rule.minQuantity}` : undefined;
}

/** Why a typed quantity is not accepted, or undefined when it is empty or within the rule's bounds. */
function quantityError(rule: Rule, raw: string): string | undefined {
  if (!raw.trim()) return undefined;
  const qty = Number(raw);
  const min = rule.minQuantity ?? 0;
  const max = rule.maxQuantity ?? Number.MAX_SAFE_INTEGER;
  if (Number.isInteger(qty) && qty >= min && qty <= max) return undefined;
  return rule.maxQuantity != null
    ? `${rule.configName} phải là số nguyên từ ${min} đến ${rule.maxQuantity}.`
    : `${rule.configName} phải là số nguyên từ ${min} trở lên.`;
}

function optionPriceTag(option: PricingOptionResponse, isBundled = false): string {
  if (isBundled) return "Đã gồm gói";
  const rate = option.basePrice ?? 0;
  if (option.modifierType === "BASE_PERCENT") return `+${rate}% cơ bản`;
  if (option.modifierType === "SUBTOTAL_PERCENT") return `+${rate}% tạm tính`;
  if (rate === 0) return "Mặc định";
  return `+${formatPrice(rate)}`;
}

function isFullWidthChipRule(rule: Rule): boolean {
  const count = (rule.options ?? []).filter((opt) => opt.optionId !== undefined).length;
  return (
    rule.selectionType === "MULTI_SELECT" ||
    (rule.selectionType === "SINGLE_SELECT" && rule.uiType === "RADIO" && count <= 4)
  );
}

function estimateRuleHeight(rule: Rule): number {
  if (isFullWidthChipRule(rule)) {
    const count = (rule.options ?? []).filter((opt) => opt.optionId !== undefined).length;
    return count > 3 ? 96 : 66;
  }
  return rule.selectionType === "QUANTITY" ? 78 : 62;
}

/**
 * Splits visible dynamic pricing rules into height-fitted sub-pages on desktop
 * so Step 2 never introduces vertical scrolling even on compact 720px laptops.
 */
function paginateRulesByHeight(rules: Rule[], maxBodyHeight: number, isDesktop: boolean): Rule[][] {
  if (!isDesktop || rules.length === 0) return [rules];

  const pages: Rule[][] = [];
  let currentPage: Rule[] = [];
  let currentHeight = 0;
  let pendingHalfRowHeight = 0;
  const rowGap = 10;

  const flushHalfRow = () => {
    if (pendingHalfRowHeight > 0) {
      currentHeight += (currentHeight > 0 ? rowGap : 0) + pendingHalfRowHeight;
      pendingHalfRowHeight = 0;
    }
  };

  for (const rule of rules) {
    const fullWidth = isFullWidthChipRule(rule);
    const ruleHeight = estimateRuleHeight(rule);

    if (fullWidth) {
      const projectedHeight =
        currentHeight +
        (pendingHalfRowHeight > 0 ? (currentHeight > 0 ? rowGap : 0) + pendingHalfRowHeight : 0);
      const nextHeight = projectedHeight + (projectedHeight > 0 ? rowGap : 0) + ruleHeight;
      if (currentPage.length > 0 && nextHeight > maxBodyHeight) {
        pages.push(currentPage);
        currentPage = [rule];
        currentHeight = ruleHeight;
        pendingHalfRowHeight = 0;
      } else {
        flushHalfRow();
        currentPage.push(rule);
        currentHeight = (currentHeight > 0 ? currentHeight + rowGap : 0) + ruleHeight;
      }
      continue;
    }

    if (pendingHalfRowHeight > 0) {
      // Fits into the second column of the current 2-column row
      const pairHeight = Math.max(pendingHalfRowHeight, ruleHeight);
      const nextHeight = (currentHeight > 0 ? currentHeight + rowGap : 0) + pairHeight;
      if (currentPage.length > 1 && nextHeight > maxBodyHeight) {
        pages.push(currentPage);
        currentPage = [rule];
        currentHeight = 0;
        pendingHalfRowHeight = ruleHeight;
      } else {
        currentPage.push(rule);
        currentHeight = nextHeight;
        pendingHalfRowHeight = 0;
      }
    } else {
      const projectedHeight = (currentHeight > 0 ? currentHeight + rowGap : 0) + ruleHeight;
      if (currentPage.length > 0 && projectedHeight > maxBodyHeight) {
        pages.push(currentPage);
        currentPage = [rule];
        currentHeight = 0;
        pendingHalfRowHeight = ruleHeight;
      } else {
        currentPage.push(rule);
        pendingHalfRowHeight = ruleHeight;
      }
    }
  }

  flushHalfRow();
  if (currentPage.length > 0) pages.push(currentPage);
  return pages.length > 0 ? pages : [rules];
}

function useCommissionWizardViewport(): {
  isDesktop: boolean;
  step2BodyBudget: number;
  maxVisibleSummaryLines: number;
} {
  const [viewport, setViewport] = useState<{ isDesktop: boolean; height: number }>({
    isDesktop: true,
    height: 800,
  });

  useEffect(() => {
    let timer: number | undefined;
    const compute = () => {
      setViewport({
        isDesktop: window.innerWidth >= 1024 && isViewportHeightLocked(window.innerHeight),
        height: window.innerHeight,
      });
    };
    compute();
    const onResize = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(compute, 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return {
    isDesktop: viewport.isDesktop,
    // Chrome on /commission/new lg+: Header (106) + main py (24) + top header (50) + gap (10) + card pad/borders (32) + step bar (48) + step subhead (26) + bottom nav (48) + gaps (16) = ~360px
    step2BodyBudget: Math.max(220, viewport.height - 368),
    maxVisibleSummaryLines: viewport.height < 780 ? 4 : 6,
  };
}

/**
 * Form tạo yêu cầu thiết kế riêng Pixel Art dạng Wizard 3 bước trên 1 màn hình desktop (không cuộn).
 */
export default function ApiCommissionForm() {
  const [pricing, setPricing] = useState<PublicCommissionPricingResponse>();
  const [pricingError, setPricingError] = useState(false);
  const [step, setStep] = useState<WizardStep>(1);
  const [tierPage, setTierPage] = useState(0);
  const [ruleSubPage, setRuleSubPage] = useState(0);
  const [tierCode, setTierCode] = useState("CUSTOM");
  const [choices, setChoices] = useState<Record<number, number[]>>({});
  const [values, setValues] = useState<Record<number, string>>({});
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [references, setReferences] = useState<File[]>([]);
  const [referenceError, setReferenceError] = useState("");
  const [agreedToSla, setAgreedToSla] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slowSubmit, setSlowSubmit] = useState(false);
  /** Đã tạo xong commission, đang chuyển trang: không cho gửi lại để tránh tạo trùng. */
  const [createdPath, setCreatedPath] = useState<string | null>(null);
  const pending = useRef(false);
  const submitTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { user, isLoading: isAuthLoading } = useAuth();
  const isGuest = !isAuthLoading && !user;
  const { extraCommissionRevisions } = useGallery({ includeOwned: false });
  const router = useRouter();
  const { isDesktop, step2BodyBudget, maxVisibleSummaryLines } = useCommissionWizardViewport();

  useEffect(() => () => submitTimers.current.forEach(clearTimeout), []);

  // Khôi phục những gì khách đã điền trước khi chuyển sang trang đăng nhập.
  useEffect(() => {
    void takeCommissionDraft().then((draft) => {
      if (!draft) return;
      setTierCode(draft.tierCode);
      setChoices(draft.choices);
      setValues(draft.values);
      setTitle(draft.title);
      setNote(draft.note);
      setReferences(draft.references);
      setAgreedToSla(draft.agreedToSla);
      setStep(3);
    });
  }, []);

  useEffect(() => {
    const request = getCommissionPricing();
    let active = true;
    request
      .then(({ data }) => {
        if (active) setPricing(data ? {
          ...data,
          tiers: data.tiers?.map((tier) => ({ ...tier, tierName: commissionPricingLabel(tier.tierName) })),
          rules: data.rules?.map((rule) => ({ ...rule, configName: commissionPricingLabel(rule.configName) })),
        } : data);
      })
      .catch((cause: unknown) => {
        if (active && !isRequestCancelled(cause)) setPricingError(true);
      });
    return () => {
      active = false;
      request.cancel();
    };
  }, []);

  const tier =
    pricing?.tiers?.find((item) => item.tierCode === tierCode) ??
    pricing?.tiers?.find((item) => item.isCustom);
  const bundledIds = useMemo(
    () => new Set(tier?.isCustom ? [] : tier?.bundledOptionIds ?? []),
    [tier],
  );
  const rules: Rule[] = useMemo(
    () =>
      (pricing?.rules ?? []).flatMap((rule) =>
        rule.configId === undefined ? [] : [{ ...rule, configId: rule.configId }],
      ),
    [pricing?.rules],
  );
  const optionsByRule = new Map(
    rules.map((rule) => [
      rule.configId,
      choices[rule.configId] ??
      (rule.options ?? []).flatMap((option) =>
        option.isDefault && option.optionId !== undefined ? [option.optionId] : [],
      ),
    ]),
  );
  const ruleByOption = new Map(
    rules.flatMap((rule) => (rule.options ?? []).map((option) => [option.optionId, rule] as const)),
  );

  function isRuleEnabledForTier(rule: Rule): boolean {
    if (!tier || tier.isCustom || bundledIds.size === 0) return true;
    return (rule.options ?? []).some(
      (option) => option.optionId !== undefined && bundledIds.has(option.optionId),
    );
  }

  function isVisible(rule: Rule, visited = new Set<number>()): boolean {
    if (rule.dependsOnOptionId == null) return true;
    const parent = ruleByOption.get(rule.dependsOnOptionId);
    return (
      !!parent &&
      !visited.has(parent.configId) &&
      !!optionsByRule.get(parent.configId)?.includes(rule.dependsOnOptionId) &&
      isVisible(parent, new Set([...visited, rule.configId]))
    );
  }

  const visible = rules.filter((rule) => isVisible(rule));
  const enabledVisible = visible.filter((rule) => isRuleEnabledForTier(rule));
  const rulePages = paginateRulesByHeight(visible, step2BodyBudget, isDesktop);
  const safeRuleSubPage = Math.min(ruleSubPage, Math.max(0, rulePages.length - 1));
  const activeRuleSlice = rulePages[safeRuleSubPage] ?? [];

  const tiers = pricing?.tiers ?? [];
  const tiersPerPage = isDesktop && step2BodyBudget < 310 ? 4 : 6;
  const tierTotalPages = Math.max(1, Math.ceil(tiers.length / tiersPerPage));
  const safeTierPage = Math.min(tierPage, tierTotalPages - 1);
  const visibleTiers = tiers.slice(safeTierPage * tiersPerPage, (safeTierPage + 1) * tiersPerPage);

  useEffect(() => {
    if (ruleSubPage >= rulePages.length) {
      setRuleSubPage(Math.max(0, rulePages.length - 1));
    }
  }, [rulePages.length, ruleSubPage]);

  useEffect(() => {
    if (tierPage >= tierTotalPages) {
      setTierPage(Math.max(0, tierTotalPages - 1));
    }
  }, [tierPage, tierTotalPages]);

  function selectTier(code: string) {
    const next = pricing?.tiers?.find((item) => item.tierCode === code);
    if (!next) return;
    setTierCode(code);
    setRuleSubPage(0);
    setError("");
    const optionIds = new Set([...(next.bundledOptionIds ?? []), ...(next.triggerOptionIds ?? [])]);
    const nextChoices: Record<number, number[]> = {};

    for (const rule of rules) {
      const selected = (rule.options ?? []).flatMap((option) =>
        option.optionId !== undefined && optionIds.has(option.optionId) ? [option.optionId] : [],
      );
      if (selected.length) nextChoices[rule.configId] = selected;
    }
    setChoices(nextChoices);
    setValues({});
  }

  /** A required quantity (the frame count) starts at its minimum so the estimate is complete from the start. */
  function quantityInput(rule: Rule): string {
    return values[rule.configId] ?? (rule.isRequired && rule.minQuantity != null ? String(rule.minQuantity) : "");
  }

  const basePrice = tier?.basePrice ?? 0;
  const baseCents = Math.round(basePrice * 100);
  const selectedLines = enabledVisible.flatMap((rule) => {
    const selected = optionsByRule.get(rule.configId) ?? [];
    const quantity = rule.selectionType === "QUANTITY" ? Number(quantityInput(rule) || 0) : 1;
    const options =
      rule.selectionType === "QUANTITY"
        ? (rule.options ?? []).slice(0, 1)
        : (rule.options ?? []).filter(
          ({ optionId }) => optionId !== undefined && selected.includes(optionId),
        );
    return options
      .filter((option) => !bundledIds.has(option.optionId!))
      .map((option) => ({
        rule,
        modifier: option.modifierType ?? "FLAT_ADD",
        rate: option.basePrice ?? 0,
        quantity,
      }));
  });

  const base = selectedLines.reduce(
    (sum, line) =>
      sum + (line.rule.isBasePrice && line.modifier === "FLAT_ADD" ? Math.round(line.rate * line.quantity * 100) : 0),
    baseCents,
  );
  const subtotal = selectedLines.reduce((sum, line) => {
    if (line.modifier === "BASE_PERCENT") return sum + Math.round((base * line.rate) / 100);
    if (line.modifier === "FLAT_ADD" && !line.rule.isBasePrice) {
      return sum + Math.round(line.rate * line.quantity * 100);
    }
    return sum;
  }, base);

  const amounts = new Map<number, number>();
  for (const line of selectedLines) {
    const cents =
      line.modifier === "FLAT_ADD"
        ? Math.round(line.rate * line.quantity * 100)
        : Math.round(((line.modifier === "BASE_PERCENT" ? base : subtotal) * line.rate) / 100);
    amounts.set(line.rule.configId, (amounts.get(line.rule.configId) ?? 0) + cents);
  }

  const priceLines = enabledVisible.map((rule) => ({
    id: rule.configId,
    label: rule.configName,
    cents: amounts.get(rule.configId) ?? 0,
  }));
  const activePriceLines = priceLines.filter((line) => line.cents !== 0);
  const visibleSummaryLines = activePriceLines.slice(0, maxVisibleSummaryLines);
  const hiddenSummaryLines = activePriceLines.slice(maxVisibleSummaryLines);
  const hiddenSummaryCents = hiddenSummaryLines.reduce((sum, line) => sum + line.cents, 0);
  const total = (baseCents + priceLines.reduce((sum, line) => sum + line.cents, 0)) / 100;

  const selectedOptions = enabledVisible.flatMap((rule): Parameters<typeof submitCommission>[0]["selectedOptions"] => {
    const configId = rule.configId;

    if (rule.selectionType === "TEXT_INPUT") {
      const text = values[configId]?.trim();
      return text ? [{ configId, textValue: text }] : [];
    }
    if (rule.selectionType === "QUANTITY") {
      const raw = quantityInput(rule).trim();
      const qty = raw ? Number(raw) : undefined;
      return qty !== undefined && qty !== null ? [{ configId, quantity: qty }] : [];
    }
    const optionIds = optionsByRule.get(configId) ?? [];
    return optionIds.length ? [{ configId, optionIds }] : [];
  });

  const missingRequiredRule = enabledVisible.find((rule) => {
    if (!rule.isRequired) return false;
    return !selectedOptions.some(({ configId }) => configId === rule.configId);
  });
  const step1Complete = Boolean(tier?.tierCode);
  const invalidQuantityRule = enabledVisible.find(
    (rule) => rule.selectionType === "QUANTITY" && quantityError(rule, quantityInput(rule)) !== undefined,
  );
  const step2Complete = !missingRequiredRule && !invalidQuantityRule;
  const step3Complete = Boolean(title.trim() && note.trim());

  function addReferences(files: File[]) {
    if (
      files.length + references.length > 5 ||
      files.some((file) => !REFERENCE_TYPES.includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024)
    ) {
      setReferenceError("Chọn tối đa 5 ảnh JPG, PNG, WEBP hoặc GIF, mỗi ảnh không quá 5 MB.");
      return;
    }
    setReferenceError("");
    setReferences((current) => [...current, ...files]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isGuest) {
      await saveCommissionDraft({ tierCode, choices, values, title, note, references, agreedToSla });
      router.push(loginPath(ROUTES.newCommission));
      return;
    }
    if (pending.current || user?.role !== "CUSTOMER") return;

    if (!tier?.tierCode) {
      setStep(1);
      setError("Vui lòng chọn gói thiết kế.");
      return;
    }

    const blockingRule = missingRequiredRule ?? invalidQuantityRule;
    if (blockingRule) {
      const targetSubPage = rulePages.findIndex((group) =>
        group.some((rule) => rule.configId === blockingRule.configId),
      );
      setStep(2);
      if (targetSubPage >= 0) setRuleSubPage(targetSubPage);
      setError(
        missingRequiredRule
          ? `Vui lòng hoàn thành thông số bắt buộc: ${missingRequiredRule.configName}.`
          : quantityError(blockingRule, quantityInput(blockingRule)) ?? "",
      );
      return;
    }

    const selectedIds = new Set(selectedOptions.flatMap((item) => item.optionIds ?? []));
    if ((tier.triggerOptionIds ?? []).some((id) => !selectedIds.has(id))) {
      setStep(1);
      setError("Các lựa chọn hiện tại chưa đáp ứng điều kiện của gói. Hãy chọn lại gói hoặc chuyển sang tùy chỉnh.");
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedDescription = note.trim();
    if (!trimmedTitle || !trimmedDescription) {
      setStep(3);
      setError("Vui lòng nhập đầy đủ tiêu đề và mô tả ý tưởng thiết kế.");
      return;
    }

    if (!agreedToSla) {
      setError("Vui lòng đồng ý với Cam kết dịch vụ (SLA) trước khi gửi.");
      return;
    }

    pending.current = true;
    setBusy(true);
    setSlowSubmit(false);
    setError("");
    const slowTimer = setTimeout(() => setSlowSubmit(true), SUBMIT_SLOW_NOTICE_MS);
    submitTimers.current.push(slowTimer);
    let created = false;
    try {
      const attachments = await Promise.all(references.map(uploadCommissionReference));
      if (loadSession()?.userId !== user.userId) throw new Error("Session changed");
      const response = await submitCommission({
        title: trimmedTitle,
        description: trimmedDescription,
        tierCode: tier.tierCode,
        attachments,
        openPaymentImmediately: false,
        selectedOptions,
      });
      created = true;
      const destination = commissionSubmitDestination(response?.data);
      setCreatedPath(destination);
      router.replace(destination);
      // Chuyển trang mềm có thể không hoàn tất (vd. tải RSC/chunk bị treo); form sẽ kẹt "Đang gửi" mãi.
      // Trang này unmount khi chuyển xong và huỷ hẹn giờ; còn ở lại thì chuyển cứng.
      submitTimers.current.push(setTimeout(() => window.location.assign(destination), SUBMIT_NAVIGATION_FALLBACK_MS));
    } catch (cause) {
      if (created) {
        // Yêu cầu đã tạo ở BE: không mở lại nút gửi (tránh tạo trùng), chỉ chuyển cứng sang danh sách.
        window.location.assign(ROUTES.profile.commissions);
        return;
      }
      setError(commissionErrorMessage(cause, "Không thể gửi yêu cầu thiết kế riêng. Hãy thử lại."));
      pending.current = false;
      setBusy(false);
    } finally {
      clearTimeout(slowTimer);
      setSlowSubmit(false);
    }
  }

  const pageHeader = (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-2.5">
      <div className="flex items-center gap-2.5">
        <div>
          <h1 className="text-xl font-black uppercase tracking-tight sm:text-2xl">
            Tạo yêu cầu thiết kế riêng
          </h1>
          <p className="hidden text-[11px] font-semibold text-text-muted sm:block">
            Chọn gói, cấu hình thông số hiển thị LED và mô tả ý tưởng để nhận báo giá từ họa sĩ.
          </p>
        </div>
      </div>
      {user && (
        <Link
          href={ROUTES.profile.commissions}
          className="btn-secondary inline-flex h-9 shrink-0 items-center gap-1.5 px-3! py-0! text-xs font-black uppercase"
        >
          <ArrowLeft size={14} />
          Quay lại danh sách
        </Link>
      )}
    </div>
  );

  if (pricingError || (pricing && !tier?.tierCode)) {
    return (
      <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
        {pageHeader}
        <div role="alert" className="neo-box-no-hover flex items-start gap-2.5 border-l-8 border-l-red-600 bg-white p-5 text-sm font-bold text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>Không tải được cấu hình giá thiết kế riêng. Vui lòng tải lại trang.</span>
        </div>
      </div>
    );
  }

  if (!pricing) {
    return (
      <div className="flex flex-col gap-3 lg:h-full lg:min-h-0" role="status" aria-label="Đang tải cấu hình thiết kế riêng">
        {pageHeader}
        <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
          <div className="neo-box-no-hover h-80 animate-pulse bg-gray-100 p-4 lg:col-span-7 lg:h-full xl:col-span-8" />
          <div className="neo-box-no-hover h-72 animate-pulse bg-gray-100 p-4 lg:col-span-5 lg:h-full xl:col-span-4" />
        </div>
      </div>
    );
  }

  const wizardTabs: Array<{ id: WizardStep; label: string; icon: typeof Layers; done: boolean }> = [
    { id: 1, label: "1. Chọn gói", icon: Layers, done: step1Complete },
    { id: 2, label: `2. Thông số (${visible.length})`, icon: Sliders, done: step2Complete },
    { id: 3, label: "3. Ý tưởng & ảnh", icon: FileText, done: step3Complete },
  ];

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2.5 lg:h-full lg:min-h-0">
      {pageHeader}

      {/* Two-Column Zero-Scroll Wizard */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: 3-Step Tabbed Card */}
        <section className="neo-box-no-hover flex flex-col bg-white p-3.5 sm:p-4 lg:col-span-7 lg:h-full lg:min-h-0 xl:col-span-8">
          {/* Stepper Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Các bước tạo yêu cầu thiết kế"
            className="grid shrink-0 grid-cols-3 gap-2 border-b-2 border-black pb-2.5"
          >
            {wizardTabs.map((item) => {
              const Icon = item.icon;
              const isActive = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setStep(item.id);
                    setError("");
                  }}
                  className={`flex h-9 cursor-pointer items-center justify-between gap-1.5 border-2 border-black px-2.5 text-left text-[11px] font-black uppercase transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${isActive
                      ? "bg-primary text-black shadow-[2px_2px_0_0_#000]"
                      : "bg-gray-50 text-text-main hover:bg-white"
                    }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <Icon size={14} className="shrink-0 text-primary-ink" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.done && (
                    <span className="grid size-4 shrink-0 place-items-center border border-black bg-[#2d6a4f] text-white">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Step Body */}
          <div className="flex min-h-0 flex-1 flex-col justify-between py-2.5">
            {step === 1 && (
              <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-text-muted">
                    Chọn gói thiết kế có sẵn để áp dụng cấu hình chuẩn hoặc Gói Tùy chỉnh để tự chọn thông số.
                  </p>
                  {tierTotalPages > 1 && (
                    <div className="flex shrink-0 items-center gap-1 text-[11px] font-black">
                      <button
                        type="button"
                        disabled={safeTierPage <= 0}
                        onClick={() => setTierPage((p) => Math.max(0, p - 1))}
                        aria-label="Trang gói trước"
                        className="grid size-7 cursor-pointer place-items-center border-2 border-black bg-white disabled:opacity-40"
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <span className="px-1 tabular-nums">
                        {safeTierPage + 1}/{tierTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeTierPage >= tierTotalPages - 1}
                        onClick={() => setTierPage((p) => Math.min(tierTotalPages - 1, p + 1))}
                        aria-label="Trang gói sau"
                        className="grid size-7 cursor-pointer place-items-center border-2 border-black bg-white disabled:opacity-40"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid min-h-0 flex-1 content-start gap-2.5 sm:grid-cols-2">
                  {visibleTiers.map((item) => {
                    const isSelected = item.tierCode === tier?.tierCode;
                    const priceLabel =
                      item.isCustom && (item.basePrice ?? 0) === 0
                        ? "Tính theo cấu hình"
                        : formatPrice(item.basePrice ?? 0);

                    return (
                      <label
                        key={item.tierId ?? item.tierCode}
                        className={`flex flex-col justify-between gap-1.5 border-2 p-3 transition-colors ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                          } ${isSelected
                            ? "border-primary-ink bg-primary/10 shadow-[3px_3px_0_0_#000]"
                            : "border-black bg-white hover:bg-gray-50"
                          }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="commission-tier"
                              value={item.tierCode}
                              checked={isSelected}
                              disabled={busy}
                              onChange={() => item.tierCode && selectTier(item.tierCode)}
                              className="size-4 shrink-0 accent-[var(--color-primary-ink)]"
                            />
                            <span className="text-xs font-black uppercase text-black sm:text-sm">
                              {item.tierName}
                            </span>
                          </span>
                          {(item.savingsAmount ?? 0) > 0 && (
                            <span className="shrink-0 border border-black bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              Tiết kiệm {formatPrice(item.savingsAmount!)}
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p
                            title={item.description}
                            className="line-clamp-2 text-[11px] leading-snug text-text-muted"
                          >
                            {item.description}
                          </p>
                        )}

                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-black/15 pt-1.5 text-[11px]">
                          <span className="font-semibold text-text-muted">
                            {extraCommissionRevisions > 0
                              ? `${(item.maxRevisions ?? 0) + extraCommissionRevisions} lượt sửa miễn phí (${item.maxRevisions ?? 0} + ${extraCommissionRevisions} hội viên)`
                              : `${item.maxRevisions ?? 0} lượt sửa miễn phí`}
                          </span>
                          <span className="font-black tabular-nums text-primary-ink">{priceLabel}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex min-h-0 flex-1 flex-col gap-2.5">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-text-muted">
                      {tier?.isCustom
                        ? "Tùy chỉnh tự do thông số & tùy chọn bổ sung cho tác phẩm LED."
                        : "Thông số thuộc gói đang sáng; các lựa chọn khác tạm khóa."}
                    </span>
                    {!tier?.isCustom && (
                      <>
                        <span className="border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase text-black">
                          Gói: {tier?.tierName}
                        </span>
                        <button
                          type="button"
                          onClick={() => selectTier("CUSTOM")}
                          className="cursor-pointer text-[11px] font-black text-primary-ink underline hover:text-black"
                        >
                          Đổi sang Tùy chỉnh →
                        </button>
                      </>
                    )}
                  </div>

                  {rulePages.length > 1 && (
                    <div className="flex shrink-0 items-center gap-1 text-[11px] font-black">
                      <span className="text-text-muted">Nhóm thông số</span>
                      <button
                        type="button"
                        disabled={safeRuleSubPage <= 0}
                        onClick={() => setRuleSubPage((p) => Math.max(0, p - 1))}
                        aria-label="Nhóm thông số trước"
                        className="grid size-7 cursor-pointer place-items-center border-2 border-black bg-white disabled:opacity-40"
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <span className="px-1 tabular-nums">
                        {safeRuleSubPage + 1}/{rulePages.length}
                      </span>
                      <button
                        type="button"
                        disabled={safeRuleSubPage >= rulePages.length - 1}
                        onClick={() => setRuleSubPage((p) => Math.min(rulePages.length - 1, p + 1))}
                        aria-label="Nhóm thông số sau"
                        className="grid size-7 cursor-pointer place-items-center border-2 border-black bg-white disabled:opacity-40"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <fieldset disabled={busy} className="grid min-h-0 flex-1 content-start gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  {activeRuleSlice.map((rule) => {
                    const id = rule.configId;
                    const selected = optionsByRule.get(id) ?? [];
                    const selectedPrice = priceLines.find((line) => line.id === id)?.cents ?? 0;
                    const validOptions = (rule.options ?? []).filter((opt) => opt.optionId !== undefined);
                    const ruleEnabled = isRuleEnabledForTier(rule);
                    const ruleDimmed = !tier?.isCustom && !ruleEnabled;

                    if (rule.selectionType === "MULTI_SELECT") {
                      const allowExtraMulti = Boolean(tier?.isCustom) || bundledIds.size === 0;
                      return (
                        <fieldset key={id} className={`space-y-1.5 sm:col-span-2 ${ruleDimmed ? "opacity-45 grayscale" : ""}`}>
                          <legend className="flex flex-wrap items-center gap-1.5 text-[11px] font-black uppercase text-text-main">
                            <span>
                              {rule.configName}
                              {ruleEnabled && rule.isRequired && <span aria-hidden className="ml-1 text-red-600">*</span>}
                            </span>
                            {ruleDimmed && (
                              <span className="border border-black/40 bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-text-muted">
                                Không áp dụng cho gói
                              </span>
                            )}
                            {rule.description && (
                              <span title={rule.description} className="cursor-help text-text-muted" aria-label={rule.description}>
                                <Info size={13} />
                              </span>
                            )}
                          </legend>
                          <div className="flex flex-wrap gap-1.5">
                            {validOptions.map((option) => {
                              const optionId = option.optionId!;
                              const checked = ruleEnabled && selected.includes(optionId);
                              const isBundled = ruleEnabled && bundledIds.has(optionId);
                              const optionDisabled = ruleDimmed || isBundled || (!isBundled && !allowExtraMulti);
                              return (
                                <label
                                  key={optionId}
                                  className={`inline-flex h-8 items-center gap-2 border-2 px-2.5 text-[11px] transition-colors ${isBundled
                                      ? "cursor-default border-primary-ink bg-primary/20 shadow-[2px_2px_0_0_#000]"
                                      : optionDisabled
                                        ? "cursor-not-allowed border-black/30 bg-gray-100 opacity-40 grayscale"
                                        : checked
                                          ? "cursor-pointer border-primary-ink bg-primary/15 shadow-[2px_2px_0_0_#000]"
                                          : "cursor-pointer border-black bg-white hover:bg-gray-50"
                                    }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="size-3.5 shrink-0 accent-[var(--color-primary-ink)] enabled:cursor-pointer disabled:cursor-not-allowed"
                                    disabled={optionDisabled}
                                    checked={checked}
                                    onChange={(event) =>
                                      setChoices({
                                        ...choices,
                                        [id]: event.target.checked
                                          ? [...selected, optionId]
                                          : selected.filter((item) => item !== optionId),
                                      })
                                    }
                                  />
                                  <span className="font-bold text-black">{optionLabel(option)}</span>
                                  <span className="font-black tabular-nums text-primary-ink">
                                    {optionPriceTag(option, isBundled)}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      );
                    }

                    if (rule.selectionType === "SINGLE_SELECT" && rule.uiType === "RADIO" && validOptions.length <= 4) {
                      const isLockedByPreset = ruleEnabled && selected.some((optionId) => bundledIds.has(optionId));
                      return (
                        <fieldset key={id} className={`space-y-1.5 sm:col-span-2 ${ruleDimmed ? "opacity-45 grayscale" : ""}`}>
                          <legend className="flex flex-wrap items-center gap-1.5 text-[11px] font-black uppercase text-text-main">
                            <span>
                              {rule.configName}
                              {ruleEnabled && rule.isRequired && <span aria-hidden className="ml-1 text-red-600">*</span>}
                            </span>
                            {ruleDimmed && (
                              <span className="border border-black/40 bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-text-muted">
                                Không áp dụng cho gói
                              </span>
                            )}
                            {rule.description && (
                              <span title={rule.description} className="cursor-help text-text-muted" aria-label={rule.description}>
                                <Info size={13} />
                              </span>
                            )}
                          </legend>
                          <div className="flex flex-wrap gap-1.5">
                            {validOptions.map((option) => {
                              const optionId = option.optionId!;
                              const checked = ruleEnabled && selected[0] === optionId;
                              const isBundled = ruleEnabled && bundledIds.has(optionId);
                              const optionDisabled = ruleDimmed || isLockedByPreset;
                              return (
                                <label
                                  key={optionId}
                                  className={`inline-flex h-8 items-center gap-2 border-2 px-2.5 text-[11px] transition-colors ${isBundled && checked
                                      ? "cursor-default border-primary-ink bg-primary/20 shadow-[2px_2px_0_0_#000]"
                                      : optionDisabled
                                        ? "cursor-not-allowed border-black/30 bg-gray-100 opacity-40 grayscale"
                                        : checked
                                          ? "cursor-pointer border-primary-ink bg-primary/15 shadow-[2px_2px_0_0_#000]"
                                          : "cursor-pointer border-black bg-white hover:bg-gray-50"
                                    }`}
                                >
                                  <input
                                    type="radio"
                                    name={`rule-${id}`}
                                    value={optionId}
                                    disabled={optionDisabled}
                                    checked={checked}
                                    onChange={() => setChoices({ ...choices, [id]: [optionId] })}
                                    className="size-3.5 shrink-0 accent-[var(--color-primary-ink)]"
                                  />
                                  <span className="font-bold text-black">{optionLabel(option)}</span>
                                  <span className="font-black tabular-nums text-primary-ink">
                                    {optionPriceTag(option, isBundled)}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      );
                    }

                    const isQuantity = rule.selectionType === "QUANTITY";
                    const isText = rule.selectionType === "TEXT_INPUT";
                    const quantityErrorText = isQuantity && ruleEnabled ? quantityError(rule, quantityInput(rule)) : undefined;
                    const isLockedChoiceByPreset = !isQuantity && !isText && ruleEnabled && selected.some((optionId) => bundledIds.has(optionId));
                    const bundledSingleOption = isLockedChoiceByPreset
                      ? validOptions.find((opt) => bundledIds.has(opt.optionId!))
                      : undefined;

                    return (
                      <div key={id} className={ruleDimmed ? "opacity-45 grayscale" : ""}>
                        <div className="block text-[11px] font-black uppercase text-text-main">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span>
                              {rule.configName}
                              {ruleEnabled && rule.isRequired && <span aria-hidden className="ml-0.5 text-red-600">*</span>}
                            </span>
                            {ruleDimmed && (
                              <span className="border border-black/40 bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-text-muted">
                                Không áp dụng cho gói
                              </span>
                            )}
                            {rule.description && (
                              <span title={rule.description} className="cursor-help text-text-muted" aria-label={rule.description}>
                                <Info size={12} />
                              </span>
                            )}
                          </span>

                          {isText || isQuantity ? (
                            <input
                              aria-label={rule.configName}
                              className={CONTROL_CLASS}
                              required={ruleEnabled && rule.isRequired}
                              disabled={ruleDimmed}
                              type={isQuantity ? "number" : "text"}
                              min={rule.minQuantity ?? undefined}
                              max={rule.maxQuantity ?? undefined}
                              maxLength={500}
                              step={isQuantity ? 1 : undefined}
                              aria-invalid={isQuantity && quantityErrorText ? true : undefined}
                              placeholder={
                                ruleDimmed
                                  ? "Không áp dụng cho gói đang chọn"
                                  : isQuantity && quantityRangeText(rule)
                                    ? quantityRangeText(rule)
                                    : rule.description || undefined
                              }
                              value={isQuantity ? quantityInput(rule) : values[id] ?? ""}
                              onChange={(event) => {
                                if (!ruleDimmed) {
                                  setValues({ ...values, [id]: event.target.value });
                                }
                              }}
                            />
                          ) : isLockedChoiceByPreset && bundledSingleOption ? (
                            <div className="mt-1 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-primary-ink bg-primary/20 px-2.5 py-1.5 text-xs shadow-[2px_2px_0_0_#000]">
                                <span className="font-black text-black">{optionLabel(bundledSingleOption)}</span>
                                <span className="border border-black bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                  Đã gồm gói
                                </span>
                              </div>
                              {validOptions.length > 1 && (
                                <div className="flex flex-wrap gap-1">
                                  {validOptions
                                    .filter((opt) => opt.optionId !== bundledSingleOption.optionId)
                                    .map((opt) => (
                                      <span
                                        key={opt.optionId}
                                        aria-disabled="true"
                                        className="inline-flex cursor-not-allowed items-center border border-black/30 bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-black opacity-40 grayscale"
                                      >
                                        {optionLabel(opt)}
                                      </span>
                                    ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <select
                              aria-label={rule.configName}
                              className={`${CONTROL_CLASS} ${ruleDimmed ? "cursor-not-allowed bg-gray-100" : "cursor-pointer"}`}
                              required={ruleEnabled && rule.isRequired}
                              disabled={ruleDimmed || isLockedChoiceByPreset}
                              value={ruleEnabled ? selected[0] ?? "" : ""}
                              onChange={(event) =>
                                setChoices({
                                  ...choices,
                                  [id]: event.target.value ? [Number(event.target.value)] : [],
                                })
                              }
                            >
                              <option value="">
                                {ruleDimmed ? "Không áp dụng cho gói" : `Chọn ${rule.configName}`}
                              </option>
                              {validOptions.map((option) => (
                                <option key={option.optionId} value={option.optionId}>
                                  {optionLabel(option)} ({optionPriceTag(option, bundledIds.has(option.optionId!))})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {quantityErrorText ? (
                          <p role="alert" className="mt-1 text-[10px] font-semibold text-red-600">
                            {quantityErrorText}
                          </p>
                        ) : (
                          isQuantity && ruleEnabled && rule.options?.[0] && (
                            <p className="mt-1 text-[10px] font-semibold tabular-nums text-primary-ink">
                              {`${rule.ruleKey === FRAME_COUNT_RULE_KEY && quantityRangeText(rule) ? `${quantityRangeText(rule)} · ` : ""}Đơn giá: ${optionPriceTag(rule.options[0])} / ${quantityUnitLabel(rule)} · Tạm tính: ${formatPrice(selectedPrice / 100)}`}
                            </p>
                          )
                        )}
                      </div>
                    );
                  })}
                </fieldset>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="commission-title" className="block text-xs font-bold uppercase text-text-main">
                    Tiêu đề yêu cầu <span aria-hidden className="text-red-600">*</span>
                  </label>
                  <input
                    id="commission-title"
                    name="title"
                    className={CONTROL_CLASS}
                    required
                    maxLength={255}
                    disabled={busy}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="VD: Mèo Cyberpunk vẫy tay 32×32"
                  />
                </div>

                <CommissionBrief
                  compact
                  note={note}
                  onNote={setNote}
                  references={references}
                  onFiles={addReferences}
                  onRemove={(index) => {
                    setReferences((current) => current.filter((_, position) => position !== index));
                    setReferenceError("");
                  }}
                  error={referenceError}
                  maxNoteLength={2000}
                />
              </div>
            )}
          </div>

          {/* Bottom Step Navigation */}
          <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t-2 border-black pt-2.5">
            <button
              type="button"
              disabled={step === 1 || busy}
              onClick={() => {
                setStep((prev) => (prev > 1 ? ((prev - 1) as WizardStep) : prev));
                setError("");
              }}
              className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3! py-0! text-xs font-black uppercase disabled:opacity-40"
            >
              <ArrowLeft size={14} />
              Bước trước
            </button>

            <span className="text-xs font-bold uppercase text-text-muted">Bước {step} / 3</span>

            {step < 3 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep((prev) => (prev < 3 ? ((prev + 1) as WizardStep) : prev));
                  setError("");
                }}
                className="btn-primary inline-flex h-9 items-center gap-1.5 px-3.5! py-0! text-xs font-black uppercase"
              >
                Tiếp theo
                <ArrowRight size={14} />
              </button>
            ) : (
              <span className="text-[11px] font-bold text-primary-ink">
                {isGuest ? "Đăng nhập để gửi yêu cầu →" : "Kiểm tra chi phí & bấm Gửi →"}
              </span>
            )}
          </div>
        </section>

        {/* Right Column: Cost Summary & Submit */}
        <aside className="lg:col-span-5 lg:h-full lg:min-h-0 xl:col-span-4">
          <section
            aria-labelledby="commission-price-heading"
            className="neo-box-no-hover flex flex-col justify-between bg-white p-3.5 sm:p-4 lg:h-full lg:min-h-0"
          >
            <div className="min-h-0 flex-1 lg:overflow-y-auto">
              <div className="mb-2.5 flex items-center gap-2 border-b-2 border-black pb-2">
                <Receipt size={16} className="text-primary-ink" />
                <h2 id="commission-price-heading" className="text-sm font-black uppercase">
                  Tóm tắt chi phí dự kiến
                </h2>
              </div>

              <div className="mb-2.5 flex items-center justify-between gap-2 border-2 border-black bg-primary/10 px-2.5 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-black uppercase text-black">{tier?.tierName}</p>
                  <p className="text-[11px] font-semibold text-primary-ink">
                    {(tier?.maxRevisions ?? 1) + extraCommissionRevisions} lượt chỉnh sửa miễn phí
                  </p>
                  {extraCommissionRevisions > 0 && (
                    <p className="text-[10px] font-bold text-[#2d6a4f]">
                      {tier?.maxRevisions ?? 1} lượt gốc của gói + {extraCommissionRevisions} lượt từ gói hội viên
                    </p>
                  )}
                </div>
                <CheckCircle2 size={16} className="shrink-0 text-primary-ink" />
              </div>

              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Giá gói cơ bản</dt>
                  <dd className="font-bold tabular-nums">{formatPrice(basePrice)}</dd>
                </div>

                {visibleSummaryLines.map((line) => (
                  <div key={line.id} className="flex justify-between gap-3">
                    <dt className="truncate text-text-muted">{line.label}</dt>
                    <dd className="shrink-0 font-bold tabular-nums">+{formatPrice(line.cents / 100)}</dd>
                  </div>
                ))}

                {hiddenSummaryLines.length > 0 && (
                  <div
                    className="flex justify-between gap-3"
                    title={hiddenSummaryLines
                      .map((line) => `${line.label}: +${formatPrice(line.cents / 100)}`)
                      .join("\n")}
                  >
                    <dt className="cursor-help text-text-muted underline decoration-dotted">
                      + {hiddenSummaryLines.length} tùy chọn bổ sung khác
                    </dt>
                    <dd className="shrink-0 font-bold tabular-nums">
                      +{formatPrice(hiddenSummaryCents / 100)}
                    </dd>
                  </div>
                )}

                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Phí kiểm duyệt yêu cầu</dt>
                  <dd className="font-bold text-primary-ink">Miễn phí</dd>
                </div>
              </dl>
            </div>

            <div className="mt-3 shrink-0 border-t-2 border-dashed border-black pt-2.5 lg:mt-auto">
              <div aria-live="polite" className="flex items-baseline justify-between gap-3">
                <span className="shrink-0 whitespace-nowrap text-xs font-black uppercase text-black">
                  Tổng dự kiến
                </span>
                <span className="shrink-0 whitespace-nowrap text-lg font-black tabular-nums text-primary-ink">
                  {formatPrice(total)}
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-2 flex items-start gap-2 border-2 border-red-600 bg-red-50 p-2 text-[11px] font-bold text-red-700"
                >
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (!isGuest && user?.role !== "CUSTOMER")}
                aria-busy={busy}
                className="btn-primary mt-2.5 flex h-10 w-full items-center justify-center gap-2 text-xs font-black uppercase"
              >
                {createdPath
                  ? "Đã gửi, đang chuyển trang…"
                  : busy
                    ? "Đang gửi yêu cầu…"
                    : isGuest
                      ? "Đăng nhập để gửi yêu cầu"
                      : "Gửi yêu cầu thiết kế"}
              </button>

              <ConsentCheckbox
                checked={agreedToSla}
                onChange={(checked) => {
                  setAgreedToSla(checked);
                  setError("");
                }}
                disabled={busy}
                className="mt-2.5"
              >
                Tôi đã đọc và đồng ý với{" "}
                <PolicyLink href={ROUTES.commissionSla}>Cam kết dịch vụ (SLA)</PolicyLink>.
              </ConsentCheckbox>

              {(createdPath || slowSubmit) && (
                <p role="status" className="mt-2 text-center text-[11px] font-bold text-text-muted">
                  {createdPath ? (
                    <>
                      Yêu cầu đã được tạo. Nếu trang chưa tự chuyển,{" "}
                      <a href={createdPath} className="underline">bấm vào đây</a>.
                    </>
                  ) : (
                    <>
                      Yêu cầu đang được xử lý lâu hơn bình thường. Đừng gửi lại; hãy kiểm tra{" "}
                      <a href={ROUTES.profile.commissions} className="underline">danh sách yêu cầu</a>{" "}
                      trước khi thử lại.
                    </>
                  )}
                </p>
              )}

              {/* Màn hình thấp: ẩn ghi chú (đã có trong SLA) để nhường chỗ cho bảng giá. */}
              <div className="mt-2.5 flex items-start gap-2 border-t border-black/15 pt-2 text-[11px] lg:[@media(max-height:779px)]:hidden leading-snug font-medium text-text-muted">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-primary-ink" />
                <span>
                  Nhân viên xác nhận báo giá trước khi mở thanh toán. Phòng trao đổi với họa sĩ mở ngay sau khi thanh toán.
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
