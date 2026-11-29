/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseListLedModelItem } from '../models/ApiResponseListLedModelItem';
import type { CreateLedModelRequest } from '../models/CreateLedModelRequest';
import type { LedModelFilterRequest } from '../models/LedModelFilterRequest';
import type { LedModelItem } from '../models/LedModelItem';
import type { UpdateLedModelRequest } from '../models/UpdateLedModelRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class LedHardwareCatalogService {
    /**
     * Update an LED hardware model (DEV-03)
     * Updates an LED model's name, stock quantity, and custom ordered specifications. Enforces canvas immutability (BR-FL5-11): if any physical LED instance exists for this model, pixel dimensions cannot be altered. Restricted to internal MANAGER and ADMIN roles.
     * @param id
     * @param requestBody
     * @returns LedModelItem LED hardware model updated successfully
     * @throws ApiError
     */
    public static updateLedModel(
        id: number,
        requestBody: UpdateLedModelRequest,
    ): CancelablePromise<LedModelItem> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/management/admin/led-models/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request: invalid path variable or validation failure`,
                401: `Unauthorized: missing or expired authentication token`,
                403: `Forbidden: caller lacks MANAGER or ADMIN role`,
                404: `Not Found: LED model does not exist`,
                409: `Conflict: duplicate modelName or canvas dimensions locked due to provisioned instances`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Deprecate an LED hardware model
     * Soft-deprecates an obsolete LED hardware model (status = DEPRECATED) without hard-deleting records or breaking provisioned devices (BR-FL5-12). If the model is linked to a PUBLISHED store product, automatically transitions the product to ARCHIVED and evicts store caches.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static deprecateLedModel(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/management/admin/led-models/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Bad Request: invalid model ID`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: requires ADMIN or MANAGER role`,
                404: `Not Found: LED model does not exist`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * List LED hardware models
     * Retrieves a paginated list of LED hardware models and warehouse inventory counts for internal ADMIN, MANAGER, and STAFF users. Supports filtering by status, canvas dimensions (widthPx/heightPx), unlinked Store product status, low-stock threshold (< 5), and case-insensitive modelName keyword. Each item includes `activeFirmware` (firmwareId, version, uploadedAt, installedDeviceCount of BOUND devices) or null when the model has no ACTIVE firmware release; releases and counts are fetched in batch for the whole page.
     * @param filter
     * @returns ApiResponseListLedModelItem Paginated LED hardware models retrieved successfully
     * @throws ApiError
     */
    public static listLedModels(
        filter: LedModelFilterRequest,
    ): CancelablePromise<ApiResponseListLedModelItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/led-models',
            query: {
                'filter': filter,
            },
            errors: {
                400: `Bad Request: invalid pagination, dimensions, or status filter parameter`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller does not hold ADMIN, MANAGER, or STAFF role`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Create an LED hardware model (DEV-02)
     * Creates a standalone LED hardware model in warehouse inventory before or independently of creating a Store listing. Restricted to internal MANAGER and ADMIN roles.
     * @param requestBody
     * @returns LedModelItem LED hardware model created successfully
     * @throws ApiError
     */
    public static createLedModel(
        requestBody: CreateLedModelRequest,
    ): CancelablePromise<LedModelItem> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/admin/led-models',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request: invalid request body or validation failed`,
                401: `Unauthorized: missing or expired authentication token`,
                403: `Forbidden: caller lacks MANAGER or ADMIN role`,
                409: `Conflict: modelName already exists`,
                500: `Internal server error`,
            },
        });
    }
}
