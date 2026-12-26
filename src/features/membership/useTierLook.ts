"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DEFAULT_TIER_SETTINGS, fetchTierSettings, type TierSetting } from "./tierSettings";
import type { MemberTier } from "./tier";

export const TIER_SETTINGS_QUERY_KEY = ["membership-tier-settings"] as const;

/** Names and frames the manager set for each tier; the built-in ones until loaded or when the API fails. */
export function useTierSettings(): TierSetting[] {
  const { data } = useQuery({
    queryKey: TIER_SETTINGS_QUERY_KEY,
    queryFn: fetchTierSettings,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return data ?? DEFAULT_TIER_SETTINGS;
}

/** `label(tier)` and `frame(tier)` for drawing a tier as the manager configured it. */
export function useTierLook() {
  const settings = useTierSettings();
  const find = (tier: MemberTier) => settings.find((setting) => setting.tier === tier);
  return {
    label: (tier: MemberTier) => find(tier)?.displayName ?? tier,
    frame: (tier: MemberTier) => find(tier)?.frameStyle ?? tier,
  };
}

export function useSetTierSettings() {
  const queryClient = useQueryClient();
  return (settings: TierSetting[]) => queryClient.setQueryData(TIER_SETTINGS_QUERY_KEY, settings);
}
