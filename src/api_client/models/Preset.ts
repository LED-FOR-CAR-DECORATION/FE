/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Full configuration of one preset or of the CUSTOM base mode
 */
export type Preset = {
    /**
     * Tier code (case-insensitive, stored upper-case). CUSTOM is the base mode
     */
    tierCode: string;
    /**
     * Display name
     */
    tierName: string;
    /**
     * Description
     */
    description?: string | null;
    /**
     * Fixed package price for presets, base fee for CUSTOM
     */
    basePrice: number;
    /**
     * Bundle discount percent (presets only; CUSTOM must be 0). Defaults to 0
     */
    discountPercent?: number | null;
    /**
     * Free revisions: BASIC = 1, ADVANCED = 3, others 1..5
     */
    maxRevisions: number;
    /**
     * Paid revision fee as a percent of the initial price. Defaults to 10
     */
    extraRevisionFeePercent?: number | null;
    /**
     * Active flag; CUSTOM cannot be deactivated. Defaults to true
     */
    isActive?: boolean | null;
    /**
     * Display order. Defaults to 0
     */
    displayOrder?: number | null;
    /**
     * Options the customer must select for this preset to apply; empty = all requests (presets only)
     */
    triggerOptionIds?: any[] | null;
    /**
     * Bundled options from active choice rules (presets only)
     */
    includedOptionIds?: any[] | null;
    /**
     * Per-tier rule configuration overrides (presets only)
     */
    ruleConfigs?: Array<{
        configId: number;
        enabled: boolean;
        includedOptionIds?: Array<number> | null;
        allowCustomerInput?: boolean | null;
        fixedQuantity?: number | null;
        fixedTextValue?: string | null;
    }> | null;
};

