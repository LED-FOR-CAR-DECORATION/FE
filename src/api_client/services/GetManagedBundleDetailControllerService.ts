/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseManagedBundleDetailResponse } from '../models/ApiResponseManagedBundleDetailResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class GetManagedBundleDetailControllerService {
    /**
     * Get managed bundle detail
     * Returns full bundle metadata and resolved LED/Character items for store management.
     * @param id
     * @returns ApiResponseManagedBundleDetailResponse OK
     * @throws ApiError
     */
    public static getDetail(
        id: number,
    ): CancelablePromise<ApiResponseManagedBundleDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/store/bundles/{id}',
            path: {
                'id': id,
            },
        });
    }
}
