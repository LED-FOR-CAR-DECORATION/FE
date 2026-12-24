"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Crown,
  HelpCircle,
  Lightbulb,
  PencilRuler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  X,
} from "lucide-react";
import { ROUTES } from "@/config/routes";
import {
  GUIDE_TOPICS,
  type GuideTopic,
  type GuideTopicId,
} from "../guideData";
import GuideStepVisual from "./GuideStepVisual";

const TOPIC_ICON: Record<GuideTopicId, typeof ShoppingBag> = {
  shopping: ShoppingBag,
  "device-app": Smartphone,
  commission: PencilRuler,
  subscription: Crown,
  warranty: ShieldCheck,
};

function isValidTopicId(raw: string | null): raw is GuideTopicId {
  return Boolean(raw && GUIDE_TOPICS.some((t) => t.id === raw));
}

export default function CustomerGuideCenter() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [activeTopicId, setActiveTopicId] = useState<GuideTopicId>(() =>
    isValidTopicId(tabParam) ? tabParam : "shopping",
  );
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (isValidTopicId(tabParam)) {
      setActiveTopicId(tabParam);
    }
  }, [tabParam]);

  const trimmedQuery = query.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return null;
    const results: Array<{
      topic: GuideTopic;
      matchedSteps: GuideTopic["steps"];
      topicMatches: boolean;
    }> = [];

    for (const topic of GUIDE_TOPICS) {
      const topicHaystack = [
        topic.shortLabel,
        topic.title,
        topic.subtitle,
        ...topic.keywords,
        ...topic.tips,
      ]
        .join(" ")
        .toLowerCase();
      const topicMatches = topicHaystack.includes(trimmedQuery);
      const matchedSteps = topic.steps.filter((step) =>
        [step.title, step.summary, step.note ?? "", ...(step.uiLabels ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(trimmedQuery),
      );
      if (topicMatches || matchedSteps.length > 0) {
        results.push({
          topic,
          matchedSteps: matchedSteps.length > 0 ? matchedSteps : topic.steps,
          topicMatches,
        });
      }
    }
    return results;
  }, [trimmedQuery]);

  const activeTopic =
    GUIDE_TOPICS.find((t) => t.id === activeTopicId) ?? GUIDE_TOPICS[0];

  return (
    <main className="flex-1 bg-[#f5f5f5] py-7 text-[#26352f] md:py-10">
      <div className="mx-auto max-w-[1200px] px-4 lg:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4 text-xs font-bold uppercase tracking-wider">
          <ol className="flex flex-wrap items-center gap-1.5 text-text-muted">
            <li>
              <Link href={ROUTES.home} className="hover:text-black hover:underline">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="text-black">
              Hướng dẫn sử dụng
            </li>
          </ol>
        </nav>

        {/* Hero + Search */}
        <header className="mb-6 border-2 border-black bg-primary p-5 shadow-[5px_5px_0_0_#000] md:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0_0_#000]">
                <BookOpen size={13} aria-hidden="true" />
                Trung tâm hướng dẫn khách hàng
              </div>
              <h1 className="mt-3 text-2xl font-black uppercase tracking-tight text-black sm:text-3xl md:text-4xl">
                Hướng dẫn sử dụng Lumintra
              </h1>
              <p className="mt-2 text-sm font-medium leading-6 text-black/85 md:text-base">
                Mọi thao tác từ chọn mua bảng LED, thanh toán VietQR, kết nối ứng dụng di động, đặt vẽ nhân vật riêng đến nâng cấp hội viên và bảo hành thiết bị — tóm gọn từng bước dễ làm theo.
              </p>
            </div>

            <div className="w-full lg:max-w-sm">
              <label
                htmlFor="guide-search-input"
                className="mb-1.5 block text-[11px] font-black uppercase tracking-wider text-black"
              >
                Tìm nhanh hướng dẫn
              </label>
              <div className="relative flex items-center">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 text-black"
                  aria-hidden="true"
                />
                <input
                  id="guide-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Vd: VietQR, Bluetooth, thiết kế riêng, bảo hành..."
                  className="w-full border-2 border-black bg-white py-2.5 pl-9 pr-9 text-xs font-bold text-black shadow-[3px_3px_0_0_#000] placeholder:font-medium placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2 grid h-6 w-6 cursor-pointer place-items-center text-black hover:bg-gray-100"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Search Results Mode */}
        {searchMatches !== null ? (
          <section aria-label="Kết quả tìm kiếm hướng dẫn" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-white px-4 py-3 shadow-[3px_3px_0_0_#000]">
              <p className="text-xs font-black uppercase text-black">
                Tìm thấy {searchMatches.length} chủ đề phù hợp cho &ldquo;{query.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="btn-secondary px-3 py-1 text-[11px] font-black uppercase"
              >
                Quay lại tất cả chủ đề
              </button>
            </div>

            {searchMatches.length === 0 ? (
              <div className="border-2 border-black bg-white p-8 text-center shadow-[3px_3px_0_0_#000]">
                <p className="text-sm font-black uppercase text-black">
                  Không tìm thấy hướng dẫn khớp từ khóa
                </p>
                <p className="mt-1.5 text-xs font-medium text-text-muted">
                  Thử từ khóa ngắn hơn như &ldquo;QR&rdquo;, &ldquo;LED&rdquo;, &ldquo;commission&rdquo;, &ldquo;hội viên&rdquo;, &ldquo;bảo hành&rdquo; hoặc xem mục Câu hỏi thường gặp.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="btn-primary px-4 py-2 text-xs font-black uppercase"
                  >
                    Xem toàn bộ hướng dẫn
                  </button>
                  <Link
                    href={ROUTES.support}
                    className="btn-secondary px-4 py-2 text-xs font-black uppercase"
                  >
                    Mở Hỗ trợ &amp; FAQ
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {searchMatches.map(({ topic, matchedSteps }) => {
                  const Icon = TOPIC_ICON[topic.id];
                  return (
                    <div
                      key={topic.id}
                      className="border-2 border-black bg-white p-5 shadow-[3px_3px_0_0_#000]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black/15 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-black bg-primary text-black">
                            <Icon size={17} aria-hidden="true" />
                          </span>
                          <div>
                            <h2 className="text-base font-black uppercase text-black">
                              {topic.title}
                            </h2>
                            <p className="text-xs font-medium text-text-muted">
                              {topic.subtitle}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTopicId(topic.id);
                            setQuery("");
                          }}
                          className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase"
                        >
                          Xem chủ đề này <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      </div>
                      <ul className="mt-3 space-y-2.5">
                        {matchedSteps.map((step) => (
                          <li
                            key={step.number}
                            className="flex items-start gap-3 border border-black/20 bg-[#f7fbf8] p-3"
                          >
                            <span className="inline-flex h-6 min-w-7 shrink-0 items-center justify-center border border-black bg-black font-mono text-[11px] font-black text-white">
                              {step.number}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-black uppercase text-black">
                                {step.title}
                              </p>
                              <p className="mt-0.5 text-xs font-medium leading-relaxed text-black/80">
                                {step.summary}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* 5-Tab Selector */}
            <div
              role="tablist"
              aria-label="Chọn chủ đề hướng dẫn"
              className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
            >
              {GUIDE_TOPICS.map((topic, idx) => {
                const Icon = TOPIC_ICON[topic.id];
                const active = topic.id === activeTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTopicId(topic.id)}
                    className={`flex cursor-pointer flex-col items-start gap-2 border-2 border-black p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${active
                      ? "bg-primary text-black shadow-[4px_4px_0_0_#000] -translate-y-0.5"
                      : "bg-white text-black hover:bg-[#eef8f1] hover:shadow-[2px_2px_0_0_#000]"
                      }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`grid h-8 w-8 place-items-center border-2 border-black ${active ? "bg-white text-black" : "bg-[#e9f5ed] text-primary-ink"
                          }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[10px] font-black uppercase text-black/65">
                        0{idx + 1}
                      </span>
                    </div>
                    <span className="text-xs font-black uppercase leading-snug tracking-wide">
                      {topic.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Topic Panel */}
            <section
              role="tabpanel"
              aria-label={activeTopic.title}
              className="space-y-5"
            >
              {/* Topic Header Card */}
              <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_0_#000] md:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                    </div>
                    <h2 className="mt-2.5 text-xl font-black uppercase tracking-tight text-black sm:text-2xl">
                      {activeTopic.title}
                    </h2>
                    <p className="mt-1.5 text-sm font-medium leading-6 text-text-muted">
                      {activeTopic.subtitle}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <Link
                      href={activeTopic.primaryCta.href}
                      className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0_0_#000]"
                    >
                      {activeTopic.primaryCta.label}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    {activeTopic.secondaryCta && (
                      <Link
                        href={activeTopic.secondaryCta.href}
                        className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
                      >
                        {activeTopic.secondaryCta.label}
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Code-drawn Visual Flow Diagram (no screenshots needed) */}
              <GuideStepVisual topicId={activeTopic.id} />

              {/* Step-by-step Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeTopic.steps.map((step) => (
                  <article
                    key={step.number}
                    className="flex flex-col justify-between border-2 border-black bg-white p-5 shadow-[3px_3px_0_0_#000]"
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-8 min-w-9 shrink-0 items-center justify-center border-2 border-black bg-black font-mono text-xs font-black text-white shadow-[2px_2px_0_0_#92c9a6]">
                          {step.number}
                        </span>
                        <h3 className="pt-0.5 text-sm font-black uppercase leading-snug text-black sm:text-base">
                          {step.title}
                        </h3>
                      </div>

                      <p className="mt-3 text-sm font-medium leading-6 text-[#26352f]">
                        {step.summary}
                      </p>

                      {step.note && (
                        <div className="mt-3 border-l-4 border-black bg-[#fffbeb] px-3 py-2 text-xs font-medium leading-relaxed text-black">
                          <strong className="font-black">Lưu ý: </strong>
                          {step.note}
                        </div>
                      )}
                    </div>

                    {step.uiLabels && step.uiLabels.length > 0 && (
                      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-black/15 pt-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-text-muted">
                          Nút trên màn hình:
                        </span>
                        {step.uiLabels.map((label) => (
                          <span
                            key={label}
                            className="inline-flex items-center border border-black bg-[#e9f5ed] px-2 py-0.5 text-[10px] font-black uppercase text-black"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {/* Tips Callout */}
              <aside className="border-2 border-black bg-[#e9f5ed] p-5 shadow-[3px_3px_0_0_#000]">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-black">
                  <Lightbulb size={16} className="text-primary-ink" aria-hidden="true" />
                  Mẹo giúp thao tác nhanh hơn
                </div>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm font-medium text-black/90">
                  {activeTopic.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </aside>
            </section>
          </>
        )}

        {/* Bottom Support Strip */}
        <section className="mt-8 flex flex-col items-start justify-between gap-4 border-2 border-black bg-white p-5 shadow-[4px_4px_0_0_#000] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center border-2 border-black bg-[#fef08a] text-black shadow-[2px_2px_0_0_#000]">
              <HelpCircle size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-black uppercase text-black">
                Vẫn còn câu hỏi chưa rõ?
              </h2>
              <p className="mt-0.5 text-xs font-medium text-text-muted">
                Xem bộ Câu hỏi thường gặp (FAQ) hoặc liên hệ trực tiếp với đội ngũ hỗ trợ Lumintra. Bạn cũng có thể bấm nút <strong>Trợ giúp</strong> ở góc dưới màn hình trên bất kỳ trang nào.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={ROUTES.support}
              className="btn-secondary px-4 py-2 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
            >
              Câu hỏi thường gặp
            </Link>
            <Link
              href={ROUTES.contact}
              className="btn-primary px-4 py-2 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
            >
              Liên hệ hỗ trợ
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

