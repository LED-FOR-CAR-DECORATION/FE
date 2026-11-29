/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseCreatedStoreProductResponse } from '../models/ApiResponseCreatedStoreProductResponse';
import type { ApiResponseListDraft } from '../models/ApiResponseListDraft';
import type { CreateStoreProductRequest } from '../models/CreateStoreProductRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DesignerStoreDraftControllerService {
    /**
     * Submit a character version for Store review
     * @param requestBody
     * @returns ApiResponseCreatedStoreProductResponse OK
     * @throws ApiError
     */
    public static submit(
        requestBody: CreateStoreProductRequest,
    ): CancelablePromise<ApiResponseCreatedStoreProductResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/designer/store/drafts',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * List unpublished character products for review
     * @returns ApiResponseListDraft OK
     * @throws ApiError
     */
    public static list4(): CancelablePromise<ApiResponseListDraft> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/store/products/drafts',
        });
    }
}
