/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseCreatedStoreProductResponse } from '../models/ApiResponseCreatedStoreProductResponse';
import type { ApiResponseItem } from '../models/ApiResponseItem';
import type { ApiResponseListItem } from '../models/ApiResponseListItem';
import type { ApiResponseMapProductStatusLong } from '../models/ApiResponseMapProductStatusLong';
import type { ApiResponseUpdatedStoreProductResponse } from '../models/ApiResponseUpdatedStoreProductResponse';
import type { ApiResponseUpdatedStoreProductStatusResponse } from '../models/ApiResponseUpdatedStoreProductStatusResponse';
import type { CreateStoreProductRequest } from '../models/CreateStoreProductRequest';
import type { UpdateStoreProductRequest } from '../models/UpdateStoreProductRequest';
import type { UpdateStoreProductStatusRequest } from '../models/UpdateStoreProductStatusRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class StoreProductManagementService {
    /**
     * Get one managed store product
     * PERF-15: same item shape as the managed list, in any status (UNPUBLISHED, PUBLISHED, ARCHIVED, DELETED). Not cached. 404 when the product does not exist.
     * @param id
     * @returns ApiResponseItem OK
     * @throws ApiError
     */
    public static detail1(
        id: number,
    ): CancelablePromise<ApiResponseItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/store/products/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Update an existing store product
     * Updates product details and optional tag associations. Historical order prices are preserved.
     * @param id
     * @param requestBody
     * @returns ApiResponseUpdatedStoreProductResponse Updated product
     * @throws ApiError
     */
    public static update4(
        id: number,
        requestBody: UpdateStoreProductRequest,
    ): CancelablePromise<ApiResponseUpdatedStoreProductResponse> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/management/admin/store/products/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid ID or payload`,
                401: `Authentication required`,
                403: `ADMIN or MANAGER required`,
                404: `Product or tag not found`,
            },
        });
    }
    /**
     * Soft-delete a store product
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static delete2(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/management/admin/store/products/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid product ID`,
                401: `Authentication required`,
                403: `ADMIN or MANAGER required`,
                404: `Product is missing or already deleted`,
            },
        });
    }
    /**
     * Archive or soft-delete a bundle
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static delete3(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/management/admin/store/bundles/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid bundle ID`,
                401: `Authentication required`,
                403: `MANAGER required`,
                404: `BUNDLE_NOT_FOUND`,
            },
        });
    }
    /**
     * List managed store products across all statuses
     * Returns paginated store products including UNPUBLISHED, PUBLISHED, ARCHIVED, and DELETED with optional productType and status filters.
     * @param productType
     * @param status
     * @param page
     * @param size
     * @returns ApiResponseListItem OK
     * @throws ApiError
     */
    public static list2(
        productType?: 'LED' | 'CHARACTER' | 'BUNDLE' | 'SUBSCRIPTION',
        status?: 'UNPUBLISHED' | 'PUBLISHED' | 'ARCHIVED' | 'DELETED',
        page?: number,
        size: number = 100,
    ): CancelablePromise<ApiResponseListItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/store/products',
            query: {
                'productType': productType,
                'status': status,
                'page': page,
                'size': size,
            },
        });
    }
    /**
     * Create an unpublished store product
     * @param requestBody
     * @returns ApiResponseCreatedStoreProductResponse Product created
     * @throws ApiError
     */
    public static create3(
        requestBody: CreateStoreProductRequest,
    ): CancelablePromise<ApiResponseCreatedStoreProductResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/admin/store/products',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
                401: `Authentication required`,
                403: `ADMIN, MANAGER or DESIGNER required`,
                404: `Tag or character version missing`,
                409: `Character version already linked`,
            },
        });
    }
    /**
     * Update store product status
     * Publishes, unpublishes, or archives an existing store product.
     * @param id
     * @param requestBody
     * @returns ApiResponseUpdatedStoreProductStatusResponse Updated product
     * @throws ApiError
     */
    public static update6(
        id: number,
        requestBody: UpdateStoreProductStatusRequest,
    ): CancelablePromise<ApiResponseUpdatedStoreProductStatusResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/admin/store/products/{id}/status',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid ID or payload`,
                401: `Authentication required`,
                403: `ADMIN or MANAGER required`,
                404: `Product is missing or deleted`,
            },
        });
    }
    /**
     * Count managed store products per status
     * PERF-15: every ProductStatus with its count (0 when empty), optionally limited to one productType. Lets the listing tabs show counts without loading every page.
     * @param productType
     * @returns ApiResponseMapProductStatusLong OK
     * @throws ApiError
     */
    public static statusCounts(
        productType?: 'LED' | 'CHARACTER' | 'BUNDLE' | 'SUBSCRIPTION',
    ): CancelablePromise<ApiResponseMapProductStatusLong> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/store/products/status-counts',
            query: {
                'productType': productType,
            },
        });
    }
}
