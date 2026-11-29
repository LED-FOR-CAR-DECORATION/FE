/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseConfirmRevisionCardResponse } from '../models/ApiResponseConfirmRevisionCardResponse';
import type { ConfirmRevisionCardRequest } from '../models/ConfirmRevisionCardRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CommissionRevisionCardsService {
    /**
     * Confirm revision brief card
     * The owning customer confirms the latest revision card. Free revisions consume quota immediately; paid revisions return a paymentSession for 10% of initialPrice and await payment.
     * @param id
     * @param requestBody
     * @returns ApiResponseConfirmRevisionCardResponse Revision confirmed; data contains commission state and optional PaymentSessionResponse
     * @throws ApiError
     */
    public static confirm(
        id: number,
        requestBody: ConfirmRevisionCardRequest,
    ): CancelablePromise<ApiResponseConfirmRevisionCardResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/commissions/{id}/revision-card/confirm',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid commission or message ID`,
                401: `Authentication required`,
                403: `Owning CUSTOMER required`,
                404: `COMMISSION_NOT_FOUND`,
                409: `Invalid state, stale card, or already processed card`,
                500: `INTERNAL_SERVER_ERROR`,
            },
        });
    }
    /**
     * Cancel pending extra-fee revision checkout
     * The owning customer cancels the active revision payment, removes its unpaid fee and returns to PREVIEW_DELIVERED. No request body. A completed payment cannot be cancelled.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static cancel(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/commissions/{id}/revision-card/cancel',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid commission ID`,
                401: `Authentication required`,
                403: `Owning CUSTOMER required`,
                404: `Commission or payment session not found`,
                409: `Invalid checkout state, card, or payment already finalized`,
                500: `Unexpected cancellation failure`,
            },
        });
    }
}
