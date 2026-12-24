"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Crown,
  HelpCircle,
  Lightbulb,
  PencilRuler,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  X,
} from "lucide-react";
import { isInternalPath, ROUTES } from "@/config/routes";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  GUIDE_TOPICS,
  resolveContextualPageGuide,
  type GuideTopicId,
} from "../guideData";

const TOPIC_ICON: Record<GuideTopicId, typeof ShoppingBag> = {
  shopping: ShoppingBag,
  "device-app": Smartphone,
  commission: PencilRuler,
  subscription: Crown,
  warranty: ShieldCheck,
};

const HIDDEN_PATHS: string[] = [ROUTES.login, ROUTES.register, ROUTES.guide];

export default function ContextualHelpWidget() {
  const pathname = usePathname() ?? "/";
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"this-page" | "all">("this-page");
  const [expandedTopicId, setExpandedTopicId] = useState<GuideTopicId | null>(null);
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const isInternalRole = Boolean(user?.role) && user?.role !== "CUSTOMER";
  const hidden =
    isInternalRole ||
    isInternalPath(pathname) ||
    HIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const pageGuide = useMemo(() => resolveContextualPageGuide(pathname), [pathname]);

  // Reset to "this-page" tab whenever the route changes
  useEffect(() => {
    setDrawerTab("this-page");
    setExpandedTopicId(pageGuide.topicId);
  }, [pathname, pageGuide.topicId]);

  // Esc to close & focus management
  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (hidden) return null;

  return (
    <>
      {/* Floating Contextual Help Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở hướng dẫn trợ giúp cho trang này"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2 border-2 border-black bg-[#fef08a] px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-black shadow-[3px_3px_0_0_#000] transition-transform hover:-translate-y-0.5 hover:bg-primary hover:shadow-[4px_4px_0_0_#000] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        <HelpCircle size={16} strokeWidth={2.5} aria-hidden="true" />
        <span>Trợ giúp</span>
      </button>

      {/* Slide-over Contextual Help Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-[90] flex justify-end bg-black/45"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="flex h-full w-full max-w-md flex-col border-l-2 border-black bg-[#f8faf8] text-text-main shadow-[-6px_0_0_0_#000]"
          >
            {/* Sticky Header */}
            <header className="shrink-0 border-b-2 border-black bg-[#e9f5ed] px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                    <BookOpen size={11} aria-hidden="true" />
                    {pageGuide.pageBadge}
                  </span>
                  <h2
                    id={titleId}
                    className="mt-2 text-base font-black uppercase leading-snug text-black"
                  >
                    {pageGuide.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-text-muted">
                    {pageGuide.subtitle}
                  </p>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng bảng trợ giúp"
                  className="btn-secondary shrink-0 p-1.5! shadow-[2px_2px_0_0_#000]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              {/* Drawer Mode Switcher */}
              <div
                role="tablist"
                aria-label="Chế độ xem hướng dẫn"
                className="mt-3.5 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === "this-page"}
                  onClick={() => setDrawerTab("this-page")}
                  className={`cursor-pointer border-2 border-black px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition-all ${drawerTab === "this-page"
                    ? "bg-primary text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-white text-black hover:bg-gray-50"
                    }`}
                >
                  Trang hiện tại
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === "all"}
                  onClick={() => setDrawerTab("all")}
                  className={`cursor-pointer border-2 border-black px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition-all ${drawerTab === "all"
                    ? "bg-primary text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-white text-black hover:bg-gray-50"
                    }`}
                >
                  Tổng quan
                </button>
              </div>
            </header>

            {/* Scrollable Body */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {drawerTab === "this-page" ? (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    {pageGuide.quickSteps.map((step, idx) => (
                      <div
                        key={step.title}
                        className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_0_#000]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-black uppercase text-black">
                            {step.title}
                          </p>
                          <span className="shrink-0 font-mono text-[10px] font-black text-text-muted">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-[#26352f]">
                          {step.detail}
                        </p>
                        {step.uiLabel && (
                          <span className="mt-2 inline-flex items-center border border-black bg-[#e9f5ed] px-2 py-0.5 text-[10px] font-black uppercase text-black">
                            Nút: {step.uiLabel}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {pageGuide.tips.length > 0 && (
                    <div className="border-2 border-black bg-[#fffbeb] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
                        <Lightbulb size={13} aria-hidden="true" />
                        Mẹo nhanh
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs font-medium leading-relaxed text-black/90">
                        {pageGuide.tips.map((tip) => (
                          <li key={tip}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {pageGuide.quickLinks.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-text-muted">
                        Đi nhanh tới mục liên quan
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pageGuide.quickLinks.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
                          >
                            {link.label}
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {GUIDE_TOPICS.map((topic) => {
                    const Icon = TOPIC_ICON[topic.id];
                    const expanded = expandedTopicId === topic.id;
                    return (
                      <div
                        key={topic.id}
                        className="overflow-hidden border-2 border-black bg-white shadow-[2px_2px_0_0_#000]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTopicId(expanded ? null : topic.id)
                          }
                          aria-expanded={expanded}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-3 text-left transition-colors ${expanded ? "bg-[#e9f5ed]" : "bg-white hover:bg-gray-50"
                            }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="grid h-7 w-7 shrink-0 place-items-center border border-black bg-primary text-black">
                              <Icon size={14} aria-hidden="true" />
                            </span>
                            <span className="truncate text-xs font-black uppercase text-black">
                              {topic.shortLabel}
                            </span>
                          </span>
                          <ChevronDown
                            size={15}
                            className={`shrink-0 text-black transition-transform ${expanded ? "rotate-180" : ""
                              }`}
                            aria-hidden="true"
                          />
                        </button>

                        {expanded && (
                          <div className="space-y-2 border-t-2 border-black p-3.5">
                            <p className="text-xs font-medium text-text-muted">
                              {topic.subtitle}
                            </p>
                            <ol className="space-y-1.5">
                              {topic.steps.map((s) => (
                                <li
                                  key={s.number}
                                  className="flex items-start gap-2 text-xs leading-relaxed text-black"
                                >
                                  <span className="mt-0.5 inline-flex h-4 min-w-5 shrink-0 items-center justify-center bg-black font-mono text-[10px] font-black text-white">
                                    {s.number}
                                  </span>
                                  <span>
                                    <strong className="font-black">{s.title}:</strong>{" "}
                                    {s.summary}
                                  </span>
                                </li>
                              ))}
                            </ol>
                            <div className="pt-1.5">
                              <Link
                                href={`${ROUTES.guide}?tab=${topic.id}`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-primary-ink hover:underline"
                              >
                                Xem chi tiết chủ đề này
                                <ArrowUpRight size={12} aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <footer className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-black bg-white px-5 py-3">
              <Link
                href={ROUTES.support}
                onClick={() => setOpen(false)}
                className="btn-secondary px-3 py-2 text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
              >
                FAQ &amp; Hỗ trợ
              </Link>
              <Link
                href={`${ROUTES.guide}?tab=${pageGuide.topicId}`}
                onClick={() => setOpen(false)}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
              >
                Hướng dẫn đầy đủ
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </footer>
          </aside>
        </div>
      )}
    </>
  );
}

