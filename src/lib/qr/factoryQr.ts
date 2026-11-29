import QRCode from "qrcode";

export interface ParsedFactoryQrPayload {
  /** Exact compact JSON string encoded into the QR code and accepted by Mobile + Backend POST /api/devices/claim */
  compactPayload: string;
  /** Indented JSON string for human-readable inspection */
  prettyPayload: string;
  /** True when payload contains valid { v, sn, mac, sig } fields matching DeviceClaim.kt & HmacFactoryQrPayloadService */
  isValidClaimSchema: boolean;
  version?: number;
  serialNumber?: string;
  macAddress?: string;
  signature?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function extractPayloadObject(raw: unknown): Record<string, unknown> | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }

  let parsed: unknown = raw;
  if (typeof parsed === "string") {
    const trimmed = parsed.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }

  const root = parsed as Record<string, unknown>;
  const wrapped = root.qrPayload;
  if (wrapped && typeof wrapped === "object" && !Array.isArray(wrapped)) {
    return wrapped as Record<string, unknown>;
  }
  if (typeof wrapped === "string" && wrapped.trim()) {
    try {
      const inner = JSON.parse(wrapped.trim());
      if (inner && typeof inner === "object" && !Array.isArray(inner)) {
        return inner as Record<string, unknown>;
      }
    } catch {
      return root;
    }
  }

  return root;
}

/**
 * Normalizes a backend factory qrPayload into the canonical compact JSON string:
 *   {"v":1,"sn":"<SN>","mac":"<MAC>","sig":"<HEX_HMAC>"}
 *
 * Strictly synchronized with:
 * - Backend: HmacFactoryQrPayloadService.generateQrPayload / parseAndVerifyQrPayload
 * - Mobile:  DeviceClaim.kt -> parseDeviceClaimPayload (ClaimDeviceScreen ML Kit scanner)
 */
export function parseFactoryQrPayload(raw: unknown): ParsedFactoryQrPayload | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }

  const obj = extractPayloadObject(raw);
  if (obj) {
    const rawSn = typeof obj.sn === "string" ? obj.sn.trim() : "";
    const rawMac = typeof obj.mac === "string" ? obj.mac.trim().toUpperCase() : "";
    const rawSig = typeof obj.sig === "string" ? obj.sig.trim().toLowerCase() : "";
    const rawVersion =
      typeof obj.v === "number" && Number.isInteger(obj.v) ? obj.v : 1;

    if (rawSn && rawMac && rawSig) {
      const canonicalObj = {
        v: rawVersion,
        sn: rawSn,
        mac: rawMac,
        sig: rawSig,
      };
      return {
        compactPayload: JSON.stringify(canonicalObj),
        prettyPayload: JSON.stringify(canonicalObj, null, 2),
        isValidClaimSchema: true,
        version: rawVersion,
        serialNumber: rawSn,
        macAddress: rawMac,
        signature: rawSig,
      };
    }

    return {
      compactPayload: JSON.stringify(obj),
      prettyPayload: JSON.stringify(obj, null, 2),
      isValidClaimSchema: false,
    };
  }

  const fallbackText = typeof raw === "string" ? raw.trim() : String(raw).trim();
  if (!fallbackText) return null;

  return {
    compactPayload: fallbackText,
    prettyPayload: fallbackText,
    isValidClaimSchema: false,
  };
}

const QR_COMMON_OPTIONS = {
  errorCorrectionLevel: "M" as const,
  margin: 4,
  color: {
    dark: "#000000",
    light: "#FFFFFF",
  },
};

export async function generateFactoryQrDataUrl(
  compactPayload: string,
  width = 512,
): Promise<string> {
  return QRCode.toDataURL(compactPayload, {
    ...QR_COMMON_OPTIONS,
    width,
  });
}

export async function generateFactoryQrSvg(compactPayload: string): Promise<string> {
  return QRCode.toString(compactPayload, {
    ...QR_COMMON_OPTIONS,
    type: "svg",
  });
}

export async function downloadFactoryQrPng(params: {
  serialNumber: string;
  qrPayload: unknown;
}): Promise<void> {
  const parsed = parseFactoryQrPayload(params.qrPayload);
  if (!parsed || typeof document === "undefined") return;

  const dataUrl = await generateFactoryQrDataUrl(parsed.compactPayload, 640);
  const link = document.createElement("a");
  const safeSn = params.serialNumber.replace(/[^a-zA-Z0-9._-]+/g, "_");
  link.href = dataUrl;
  link.download = `lumintra-qr-${safeSn}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface PrintFactoryQrStickerParams {
  serialNumber: string;
  macAddress: string;
  modelName: string;
  qrPayload: unknown;
}

/**
 * Generates an inline vector SVG QR code from the canonical compact factory payload
 * and prints a scannable Lumintra device activation label via a hidden print iframe.
 */
export async function printFactoryQrSticker(
  params: PrintFactoryQrStickerParams,
): Promise<void> {
  if (typeof document === "undefined") return;
  const parsed = parseFactoryQrPayload(params.qrPayload);
  if (!parsed) return;

  const qrSvg = await generateFactoryQrSvg(parsed.compactPayload);

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = win?.document;
  if (!doc || !win) {
    document.body.removeChild(iframe);
    return;
  }

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  doc.open();
  doc.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Tem QR - ${escapeHtml(params.serialNumber)}</title>
  <style>
    @page {
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      color: #000;
      background: #fff;
    }
    .sticker {
      width: 340px;
      border: 3px solid #000;
      background: #fff;
      padding: 16px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #000;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .brand {
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .tag {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      border: 1.5px solid #000;
      padding: 2px 6px;
      background: #dcfce7;
    }
    .qr-wrap {
      display: flex;
      justify-content: center;
      align-items: center;
      border: 2px solid #000;
      background: #fff;
      padding: 8px;
      margin: 0 auto 14px;
      width: 244px;
      height: 244px;
    }
    .qr-wrap svg {
      display: block;
      width: 224px;
      height: 224px;
      shape-rendering: crispEdges;
    }
    .meta {
      border-top: 2px dashed #000;
      padding-top: 10px;
      font-size: 12px;
      line-height: 1.5;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }
    .meta-label {
      font-weight: 700;
      text-transform: uppercase;
      font-size: 10px;
      color: #444;
    }
    .meta-value {
      font-weight: 900;
      text-align: right;
      word-break: break-all;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
    }
    .hint {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1.5px solid #000;
      text-align: center;
      font-size: 10px;
      font-weight: 700;
      color: #222;
    }
  </style>
</head>
<body>
  <div class="sticker">
    <div class="header">
      <span class="brand">LUMINTRA</span>
      <span class="tag">TEM KÍCH HOẠT QR</span>
    </div>
    <div class="qr-wrap">${qrSvg}</div>
    <div class="meta">
      <div class="meta-row">
        <span class="meta-label">Mẫu LED</span>
        <span class="meta-value">${escapeHtml(params.modelName)}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Serial</span>
        <span class="meta-value mono">${escapeHtml(params.serialNumber)}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">MAC</span>
        <span class="meta-value mono">${escapeHtml(params.macAddress)}</span>
      </div>
    </div>
    <p class="hint">Quét mã bằng ứng dụng Lumintra Mobile để kích hoạt thiết bị &amp; bảo hành</p>
  </div>
</body>
</html>`);
  doc.close();

  win.addEventListener("afterprint", cleanup, { once: true });
  // Give the browser one animation frame to finish laying out the inline SVG before opening Print Preview.
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      try {
        win.focus();
        win.print();
      } finally {
        setTimeout(cleanup, 60_000);
        resolve();
      }
    }, 60);
  });
}
