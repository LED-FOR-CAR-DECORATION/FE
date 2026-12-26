"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { GOOGLE_CLIENT_ID } from "../googleClient";

/** Giới hạn bề rộng nút do Google quy định. */
const MAX_WIDTH = 400;
/** Quá thời gian này mà script của Google chưa sẵn sàng thì báo lỗi, không để ô trống mãi. */
const LOAD_TIMEOUT_MS = 10_000;

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

/**
 * Nút "Tiếp tục với Google" (Google Identity Services). Google bắt buộc dùng nút do họ vẽ thì mới trả về ID token.
 * Client ID lấy ở `googleClient.ts`.
 */
export default function GoogleSignInButton({
  onCredential,
  divider = true,
}: {
  onCredential: (idToken: string) => void;
  /** Dòng "hoặc dùng email" dưới nút, chỉ cần ở trang đăng nhập / đăng ký. */
  divider?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  });

  // Script về muộn sau timeout thì `ready` vẫn bật và nút hiện lại.
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setFailed(true), LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    const container = containerRef.current;
    const google = window.google;
    if (!ready || !container || !google) return;
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => response.credential && callbackRef.current(response.credential),
    });
    container.replaceChildren();
    google.accounts.id.renderButton(container, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      logo_alignment: "center",
      locale: "vi",
      width: Math.min(MAX_WIDTH, container.clientWidth),
    });
  }, [ready, failed]);

  return (
    <div className="flex flex-col gap-3">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => {
          setFailed(false);
          setReady(true);
        }}
        onError={() => setFailed(true)}
      />
      {failed ? (
        <p role="status" className="border-2 border-black bg-gray-50 p-2 text-center text-xs font-semibold text-text-muted">
          Không tải được nút đăng nhập Google. Bạn vẫn dùng email được.
        </p>
      ) : (
        <div className="border-2 border-black p-1 shadow-[3px_3px_0_0_#000]">
          <div ref={containerRef} className="flex min-h-10 w-full justify-center overflow-hidden" />
        </div>
      )}
      {divider && (
        <div className="flex items-center gap-2.5 text-[10.5px] font-extrabold uppercase text-text-muted">
          <span className="h-0.5 flex-1 bg-gray-200" />
          hoặc dùng email
          <span className="h-0.5 flex-1 bg-gray-200" />
        </div>
      )}
    </div>
  );
}
