/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseListManagementPricingTierResponse } from '../models/ApiResponseListManagementPricingTierResponse';
import type { ApiResponseManagementPricingRuleResponse } from '../models/ApiResponseManagementPricingRuleResponse';
import type { CreatePricingRuleRequest } from '../models/CreatePricingRuleRequest';
import type { ManagementCommissionPricingResponse } from '../models/ManagementCommissionPricingResponse';
import type { ManagementPricingRuleResponse } from '../models/ManagementPricingRuleResponse';
import type { ManagementPricingTierResponse } from '../models/ManagementPricingTierResponse';
import type { UpdateCommissionPresetsRequest } from '../models/UpdateCommissionPresetsRequest';
import type { UpdatePricingRuleRequest } from '../models/UpdatePricingRuleRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CommissionPricingManagementService {
    /**
     * Configure commission presets and the CUSTOM base mode
     * Creates or fully replaces each listed tier, keyed by tierCode (case-insensitive); tiers not listed are unchanged and an unknown code creates a new preset. maxRevisions: BASIC = 1, ADVANCED = 3, others 1..5. CUSTOM cannot be deactivated, Bundle or trigger on options, or carry a discount. Presets may Bundle options of active SINGLE_SELECT/MULTI_SELECT rules (one per single-select rule); every Bundled option's prerequisite chain (max depth 5) must be Bundled or listed in triggerOptionIds. No CUSTOM-over-preset price floor; changes only affect future commission requests. Returns every tier after the update.
     * @param requestBody
     * @returns ApiResponseListManagementPricingTierResponse Presets updated
     * @throws ApiError
     */
    public static updatePresets(
        requestBody: UpdateCommissionPresetsRequest,
    ): CancelablePromise<ApiResponseListManagementPricingTierResponse> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/management/commissions/presets',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body or preset configuration`,
                401: `Unauthenticated`,
                403: `Requires MANAGER or ADMIN role`,
            },
        });
    }
    /**
     * Create custom commission pricing rule
     * Creates a new custom commission pricing rule using reusable primitives (SINGLE_SELECT, MULTI_SELECT, QUANTITY, TEXT_INPUT), deterministic modifiers (FLAT_ADD, BASE_PERCENT, SUBTOTAL_PERCENT), and optional acyclic multi-level visibility dependencies (depth <= 5).
     * @param requestBody
     * @returns ManagementPricingRuleResponse Custom pricing rule created successfully
     * @throws ApiError
     */
    public static createCustomPricingRule(
        requestBody: CreatePricingRuleRequest,
    ): CancelablePromise<ManagementPricingRuleResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/commissions/pricing/rules',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Validation failed or invalid rule configuration`,
                401: `Unauthenticated or missing/invalid token`,
                403: `Access denied: requires MANAGER or ADMIN role`,
                409: `Duplicate rule code conflict`,
                500: `Internal server error occurred`,
            },
        });
    }
    /**
     * View management pricing rule detail
     * Retrieves full details of a specific commission pricing configuration rule, including all options and dependency metadata.
     * @param ruleId Unique ID of the pricing configuration rule
     * @returns ManagementPricingRuleResponse Pricing rule detail retrieved successfully
     * @throws ApiError
     */
    public static getManagementPricingRuleDetail(
        ruleId: number,
    ): CancelablePromise<ManagementPricingRuleResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/pricing/rules/{ruleId}',
            path: {
                'ruleId': ruleId,
            },
            errors: {
                400: `Invalid path variable ruleId`,
                401: `Unauthenticated or missing/invalid token`,
                403: `Access denied: requires MANAGER or ADMIN role`,
                404: `Pricing rule not found`,
                500: `Internal server error occurred`,
            },
        });
    }
    /**
     * Remove a custom commission pricing rule
     * Deactivates an unused custom rule while preserving historical commission pricing.
     * @param ruleId
     * @returns any OK
     * @throws ApiError
     */
    public static deletePricingRule(
        ruleId: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/management/commissions/pricing/rules/{ruleId}',
            path: {
                'ruleId': ruleId,
            },
        });
    }
    /**
     * Update a commission pricing rule
     * Partial update; null fields keep their value. System rules: name, description, display order and option label/price/modifierType/isActive/displayOrder; rule code, selection type, UI type, base flag, quantity bounds, required flag, dependency, rule deactivation and removal of core options are locked (409). Custom rules: also UI type, base flag, quantity bounds, required/active flags and an acyclic dependency (max depth 5). Options are soft-deactivated; deactivating anything an active preset or rule still uses returns 409 PRICING_RULE_IN_USE. Validation failures return 400, unknown rule 404.
     * @param ruleId
     * @param requestBody
     * @returns ApiResponseManagementPricingRuleResponse OK
     * @throws ApiError
     */
    public static updatePricingRule(
        ruleId: number,
        requestBody: UpdatePricingRuleRequest,
    ): CancelablePromise<ApiResponseManagementPricingRuleResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/commissions/pricing/rules/{ruleId}',
            path: {
                'ruleId': ruleId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * View commission pricing configuration overview
     * Retrieves lightweight summary lists of all pricing tiers and configuration rules (active and inactive) for administrative management.
     * @param expand PERF-22: `rules` also returns ruleDetails (every rule with its options), replacing one GET /rules/{ruleId} per rule
     * @returns ManagementCommissionPricingResponse Commission pricing configuration overview retrieved successfully
     * @throws ApiError
     */
    public static getManagementPricing(
        expand?: string,
    ): CancelablePromise<ManagementCommissionPricingResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/pricing',
            query: {
                'expand': expand,
            },
            errors: {
                401: `Unauthenticated or missing/invalid token`,
                403: `Access denied: requires MANAGER or ADMIN role`,
                500: `Internal server error occurred`,
            },
        });
    }
    /**
     * View management pricing tier detail
     * Retrieves full details of a specific commission pricing tier, including Bundled rule options and discount breakdown.
     * @param tierId Unique ID of the pricing tier
     * @returns ManagementPricingTierResponse Pricing tier detail retrieved successfully
     * @throws ApiError
     */
    public static getManagementPricingTierDetail(
        tierId: number,
    ): CancelablePromise<ManagementPricingTierResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/commissions/pricing/tiers/{tierId}',
            path: {
                'tierId': tierId,
            },
            errors: {
                400: `Invalid path variable tierId`,
                401: `Unauthenticated or missing/invalid token`,
                403: `Access denied: requires MANAGER or ADMIN role`,
                404: `Pricing tier not found`,
                500: `Internal server error occurred`,
            },
        });
    }
}
