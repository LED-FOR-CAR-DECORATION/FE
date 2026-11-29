/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseDeprecateFirmwareResponse } from '../models/ApiResponseDeprecateFirmwareResponse';
import type { ApiResponseListFirmwareReleaseResponse } from '../models/ApiResponseListFirmwareReleaseResponse';
import type { ApiResponseUploadFirmwareResponse } from '../models/ApiResponseUploadFirmwareResponse';
import type { DeprecateFirmwareRequest } from '../models/DeprecateFirmwareRequest';
import type { FirmwareFilterRequest } from '../models/FirmwareFilterRequest';
import type { UploadFirmwareRequest } from '../models/UploadFirmwareRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class FirmwareManagementService {
    /**
     * List firmware releases (DEV-11)
     * ADMIN only (BR-FL4-04). Paginated catalog (size up to 100) filtered by modelId and status (ACTIVE, SUPERSEDED, DEPRECATED), newest upload first. Items are in data, paging in meta. installedDeviceCount is the number of customer-bound (BOUND) devices recorded on the release. status=ACTIVE&size=1 returns the latest ACTIVE release.
     * @param filter
     * @returns ApiResponseListFirmwareReleaseResponse Firmware releases retrieved
     * @throws ApiError
     */
    public static listFirmwareReleases(
        filter: FirmwareFilterRequest,
    ): CancelablePromise<ApiResponseListFirmwareReleaseResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/admin/firmware',
            query: {
                'filter': filter,
            },
            errors: {
                400: `VALIDATION_FAILED: invalid page, size, modelId or status`,
                401: `Missing or invalid JWT`,
                403: `Caller is not ADMIN`,
            },
        });
    }
    /**
     * Upload a firmware release (DEV-12)
     * ADMIN only (BR-FL4-04). Accepts an ESP32 .bin image with modelId, semantic version and changelog. The server checks the 0xE9 magic byte and size limit (BR-GEN-08), computes SHA-256 (BR-FL4-02), stores the binary privately at firmware/{modelId}/{version}.bin and makes it the model's single ACTIVE release; the previous ACTIVE release becomes SUPERSEDED. DEPRECATED LED models are allowed (BR-FL5-12).
     * @param formData
     * @returns ApiResponseUploadFirmwareResponse Firmware release created and ACTIVE
     * @throws ApiError
     */
    public static uploadFirmware(
        formData?: UploadFirmwareRequest,
    ): CancelablePromise<ApiResponseUploadFirmwareResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/admin/firmware',
            formData: formData,
            mediaType: 'multipart/form-data',
            errors: {
                400: `INVALID_FIRMWARE_BINARY (empty, too small, too large, missing 0xE9) or VALIDATION_FAILED (fields)`,
                401: `Missing or invalid JWT`,
                403: `Caller is not an active ADMIN`,
                404: `LED_MODEL_NOT_FOUND`,
                409: `FIRMWARE_VERSION_CONFLICT: version exists or is not higher than every existing version of the model`,
                413: `PAYLOAD_TOO_LARGE: request exceeds the server multipart limit`,
            },
        });
    }
    /**
     * Deprecate a firmware release (DEV-13)
     * ADMIN only (BR-FL4-04). Marks the release DEPRECATED with the reason, time and admin; the row and stored binary are kept (BR-FL4-05) and deprecation cannot be undone. If the release was ACTIVE, the model's highest-version SUPERSEDED release becomes ACTIVE (rollback); with none, the model has no ACTIVE release. Deprecating a SUPERSEDED release promotes nothing.
     * @param id
     * @param requestBody
     * @returns ApiResponseDeprecateFirmwareResponse Release deprecated; returns deprecated, newActiveFirmware and affectedDeviceCount
     * @throws ApiError
     */
    public static deprecateFirmware(
        id: number,
        requestBody: DeprecateFirmwareRequest,
    ): CancelablePromise<ApiResponseDeprecateFirmwareResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/admin/firmware/{id}/deprecate',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `VALIDATION_FAILED: reason missing, blank or longer than 1000 characters`,
                401: `Missing or invalid JWT`,
                403: `Caller is not an active ADMIN`,
                404: `FIRMWARE_NOT_FOUND`,
                409: `FIRMWARE_ALREADY_DEPRECATED`,
            },
        });
    }
}
