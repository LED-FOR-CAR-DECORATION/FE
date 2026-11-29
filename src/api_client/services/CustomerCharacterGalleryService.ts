/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseCustomerActiveSubscriptionResponse } from '../models/ApiResponseCustomerActiveSubscriptionResponse';
import type { ApiResponseCustomerSubscriptionBenefitsResponse } from '../models/ApiResponseCustomerSubscriptionBenefitsResponse';
import type { ApiResponseListCustomerActiveSubscriptionResponse } from '../models/ApiResponseListCustomerActiveSubscriptionResponse';
import type { CustomerOwnedCharacterResponse } from '../models/CustomerOwnedCharacterResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CustomerCharacterGalleryService {
    /**
     * Get aggregated customer subscription benefits
     * Retrieves the customer's combined effective entitlements (all-access characters, mobile text profile limit, free commission revisions per request, available upgrade credit), all active plans, and expired subscription history.
     * @returns ApiResponseCustomerSubscriptionBenefitsResponse OK
     * @throws ApiError
     */
    public static getSubscriptionBenefits(): CancelablePromise<ApiResponseCustomerSubscriptionBenefitsResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/customer/subscriptions/benefits',
        });
    }
    /**
     * Get active customer subscription
     * Retrieves the customer's currently active subscription entitlement (e.g. All-Access VIP Pass), or null if none is active.
     * @returns ApiResponseCustomerActiveSubscriptionResponse OK
     * @throws ApiError
     */
    public static getActiveSubscription(): CancelablePromise<ApiResponseCustomerActiveSubscriptionResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/customer/subscriptions/active',
        });
    }
    /**
     * List all active customer subscriptions
     * Retrieves all currently active, non-expired subscription entitlements owned by the authenticated customer.
     * @returns ApiResponseListCustomerActiveSubscriptionResponse OK
     * @throws ApiError
     */
    public static listActiveSubscriptions(): CancelablePromise<ApiResponseListCustomerActiveSubscriptionResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/customer/subscriptions/active/all',
        });
    }
    /**
     * List customer owned characters
     * Retrieves all character animations purchased and owned by the authenticated customer. Strictly ordered by purchase timestamp descending. Returns order and store product linkage for purchases, along with animation specifications (previewGifUrl, frameCount, frameDelayMs) for connected LED display rendering.
     * @param includeCommissions PERF-07: also return accepted artwork of completed commissions (sourceType=COMMISSION, characterId null), merged by date
     * @returns CustomerOwnedCharacterResponse Owned characters retrieved successfully
     * @throws ApiError
     */
    public static listOwnedCharacters(
        includeCommissions: boolean = false,
    ): CancelablePromise<Array<CustomerOwnedCharacterResponse>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/customer/characters/owned',
            query: {
                'includeCommissions': includeCommissions,
            },
            errors: {
                401: `Unauthorized: missing or invalid authentication token`,
                403: `Forbidden: caller lacks required CUSTOMER role`,
            },
        });
    }
}
