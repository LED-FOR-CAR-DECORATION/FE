/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Key performance indicators summary
 */
export type KpiSummary = {
    /**
     * Total revenue achieved in the reporting period in VND
     */
    totalRevenue?: number;
    /**
     * Percentage growth compared with reference period
     */
    revenueGrowthPercent?: number;
    /**
     * Human-readable label for the comparison timeframe
     */
    revenuePeriod?: string;
    /**
     * Total store characters submitted by designers awaiting manager approval
     */
    pendingCharactersCount?: number;
    /**
     * Total customer custom artwork commission requests awaiting initial review
     */
    pendingCommissionsCount?: number;
    /**
     * Total warranty claims awaiting initial manager review (PENDING)
     */
    pendingWarrantyClaimsCount?: number;
    /**
     * Total LED models with inventory strictly below minimum threshold
     */
    lowStockModelsCount?: number;
    /**
     * Total promotional Bundles currently active
     */
    activeBundlesCount?: number;
    /**
     * Total subscription membership tiers currently published on the store
     */
    activeSubscriptionsCount?: number;
    /**
     * Total active commission pricing configuration rules
     */
    activePriceConfigsCount?: number;
};

