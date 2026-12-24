import axios from "axios";
import { getApiBaseUrl, OpenAPI } from "@/lib/api/client";
import { getSessionToken } from "@/lib/auth/session";
import { TIER_LABEL, TIER_ORDER, type MemberTier } from "./tier";

/** Tier as the API spells it. */
export type ApiMemberTier = "BRONZE" | "SILVER" | "GOLD" | "LEGEND";

export interface TierSetting {
  tier: MemberTier;
  /** Name on the badge, e.g. "VÀNG". */
  displayName: string;
  /** Which built-in frame (ring, crown, backdrop) this tier is drawn with. */
  frameStyle: MemberTier;
}

export const toApiTier = (tier: MemberTier): ApiMemberTier => tier.toUpperCase() as ApiMemberTier;

export function fromApiTier(value: string | null | undefined): MemberTier | null {
  const tier = value?.toLowerCase();
  return TIER_ORDER.includes(tier as MemberTier) ? (tier as MemberTier) : null;
}

export const DEFAULT_TIER_SETTINGS: TierSetting[] = TIER_ORDER.map((tier) => ({
  tier,
  displayName: TIER_LABEL[tier],
  frameStyle: tier,
}));

interface RawTierSetting {
  tier?: string;
  displayName?: string;
  frameStyle?: string;
}

/** Fills any tier the API left out with its default, keeping rank order. */
function normalize(rows: RawTierSetting[] | null | undefined): TierSetting[] {
  const byTier = new Map<MemberTier, TierSetting>();
  for (const row of rows ?? []) {
    const tier = fromApiTier(row.tier);
    if (!tier) continue;
    byTier.set(tier, {
      tier,
      displayName: row.displayName?.trim() || TIER_LABEL[tier],
      frameStyle: fromApiTier(row.frameStyle) ?? tier,
    });
  }
  return DEFAULT_TIER_SETTINGS.map((fallback) => byTier.get(fallback.tier) ?? fallback);
}

export async function fetchTierSettings(): Promise<TierSetting[]> {
  const { data } = await axios.get<{ data?: RawTierSetting[] }>("/api/store/membership-tiers", {
    baseURL: getApiBaseUrl(),
    withCredentials: OpenAPI.WITH_CREDENTIALS,
  });
  return normalize(data?.data);
}

export async function saveTierSettings(settings: TierSetting[]): Promise<TierSetting[]> {
  const token = await getSessionToken();
  const { data } = await axios.put<{ data?: RawTierSetting[] }>(
    "/api/management/admin/store/membership-tiers",
    {
      tiers: settings.map((setting) => ({
        tier: toApiTier(setting.tier),
        displayName: setting.displayName.trim(),
        frameStyle: toApiTier(setting.frameStyle),
      })),
    },
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  return normalize(data?.data);
}
