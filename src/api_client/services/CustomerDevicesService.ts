/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseCustomerDeviceDetailResponse } from '../models/ApiResponseCustomerDeviceDetailResponse';
import type { ApiResponseInstalledFirmwareResponse } from '../models/ApiResponseInstalledFirmwareResponse';
import type { ApiResponseListCustomerDeviceItem } from '../models/ApiResponseListCustomerDeviceItem';
import type { ApiResponseOtaCheckResponse } from '../models/ApiResponseOtaCheckResponse';
import type { ApiResponseOtaSessionResponse } from '../models/ApiResponseOtaSessionResponse';
import type { ClaimDeviceRequest } from '../models/ClaimDeviceRequest';
import type { ClaimDeviceResponse } from '../models/ClaimDeviceResponse';
import type { CreateOtaSessionRequest } from '../models/CreateOtaSessionRequest';
import type { CustomerDeviceFilterRequest } from '../models/CustomerDeviceFilterRequest';
import type { ReportInstalledFirmwareRequest } from '../models/ReportInstalledFirmwareRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CustomerDevicesService {
    /**
     * Create a one-time OTA download session (DEV-21)
     * CUSTOMER only, for a BOUND device the caller owns. firmwareId must be the device model's ACTIVE release and nonce the 32-hex value the device returned from get_ota_info. Returns a single-use 64-hex token valid for 10 minutes; the app passes it to the device (ota_start), which then downloads the firmware itself. Issuing a session revokes the device's previous open session. The token is shown only in this response.
     * @param id LED device (instance) id
     * @param requestBody
     * @returns ApiResponseOtaSessionResponse Session created
     * @throws ApiError
     */
    public static createOtaSession(
        id: number,
        requestBody: CreateOtaSessionRequest,
    ): CancelablePromise<ApiResponseOtaSessionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/devices/{id}/ota/sessions',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `VALIDATION_FAILED: firmwareId missing or nonce not 32 lowercase hex characters`,
                401: `Missing or invalid JWT`,
                403: `Not a CUSTOMER, or DEVICE_OWNERSHIP_MISMATCH`,
                404: `LED_INSTANCE_NOT_FOUND or FIRMWARE_NOT_FOUND`,
                409: `DEVICE_NOT_BOUND or FIRMWARE_NOT_ACTIVE`,
            },
        });
    }
    /**
     * Claim an LED device via factory QR code
     * Verifies the cryptographic HMAC-SHA256 signature embedded in the scanned factory QR payload, confirms the device is not already bound, verifies that the physical unit was fulfilled for a DELIVERED or COMPLETED order owned by the authenticated customer, and atomically binds the device to the customer's account while activating its 180-day warranty.
     * @param requestBody
     * @returns ClaimDeviceResponse Device claimed and warranty activated successfully
     * @throws ApiError
     */
    public static claimDevice(
        requestBody: ClaimDeviceRequest,
    ): CancelablePromise<ClaimDeviceResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/devices/claim',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Validation error or invalid/tampered QR code signature (INVALID_DEVICE_QR)`,
                401: `Unauthorized — missing, expired, or invalid JWT token`,
                403: `Forbidden — requires CUSTOMER role, or device does not belong to an order owned by this customer (DEVICE_OWNERSHIP_MISMATCH)`,
                404: `LED hardware instance not found (LED_INSTANCE_NOT_FOUND)`,
                409: `Conflict — device is already bound (DEVICE_ALREADY_BOUND) or the associated order is not yet DELIVERED/COMPLETED (ORDER_NOT_DELIVERED_YET)`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Report the firmware installed on a device (DEV-10B)
     * CUSTOMER only, for a BOUND device the caller owns. Called by the app after the device confirms it booted the new firmware. Records the release as the device's current firmware and closes the device's open OTA session for that release (COMPLETED). Releases in any status are accepted, including DEPRECATED, because this records what is actually installed. Reporting the release already recorded returns 200 and changes nothing.
     *
     * **Trust note:** this value is what the app reports, not proof of what is on the device; the server cannot verify it. Warranty decisions about unofficial firmware (BR-FL5-05) rely on inspecting the physical device.
     * @param id LED device (instance) id
     * @param requestBody
     * @returns ApiResponseInstalledFirmwareResponse Installed firmware recorded
     * @throws ApiError
     */
    public static reportInstalledFirmware(
        id: number,
        requestBody: ReportInstalledFirmwareRequest,
    ): CancelablePromise<ApiResponseInstalledFirmwareResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/devices/{id}/firmware',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `VALIDATION_FAILED: firmwareId missing or not positive`,
                401: `Missing or invalid JWT`,
                403: `Not a CUSTOMER, or DEVICE_OWNERSHIP_MISMATCH`,
                404: `LED_INSTANCE_NOT_FOUND or FIRMWARE_NOT_FOUND`,
                409: `DEVICE_NOT_BOUND or FIRMWARE_MODEL_MISMATCH`,
            },
        });
    }
    /**
     * List customer owned LED devices
     * Returns a paginated list of physical LED hardware devices currently bound to the authenticated CUSTOMER account, ordered from newest to oldest by pairing timestamp (`boundAt DESC`). Includes device identifiers, BLE MAC address, display name, lifecycle status, hardware model resolution (`widthPx` x `heightPx`), reported firmware ID, and computed warranty status.
     * @param filter
     * @returns ApiResponseListCustomerDeviceItem Paginated list of customer-owned LED hardware devices retrieved successfully
     * @throws ApiError
     */
    public static listDevices(
        filter: CustomerDeviceFilterRequest,
    ): CancelablePromise<ApiResponseListCustomerDeviceItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/devices',
            query: {
                'filter': filter,
            },
            errors: {
                400: `Invalid pagination parameters`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Authenticated user does not hold the CUSTOMER role`,
                500: `Unexpected internal server error`,
            },
        });
    }
    /**
     * Get customer owned LED device detail
     * Returns the full hardware profile, linked parent LED model specifications (including deprecated models for already-owned hardware), calculated warranty coverage status, and original purchase order fulfillment linkage for a single device owned by the authenticated CUSTOMER account. Factory QR payload secrets and live BLE state are omitted.
     * @param id Unique LED hardware device identifier (instance ID)
     * @returns ApiResponseCustomerDeviceDetailResponse Customer-owned LED hardware device details retrieved successfully
     * @throws ApiError
     */
    public static getDeviceDetail(
        id: number,
    ): CancelablePromise<ApiResponseCustomerDeviceDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/devices/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid device path identifier`,
                401: `Missing, expired, or invalid JWT access token`,
                403: `Caller lacks the CUSTOMER role or does not own the requested LED hardware device`,
                404: `Requested LED hardware device was not found`,
                500: `Unexpected internal server error`,
            },
        });
    }
    /**
     * Check for a firmware update or rollback (DEV-10)
     * CUSTOMER only, for a BOUND device the caller owns. The current version is the BLE-reported currentVersion, else the recorded firmware's version, else UNKNOWN. updateAvailable is true when the device model has an ACTIVE release whose version differs (not just newer); isRollback is true when the current version is higher than the ACTIVE one or DEPRECATED. Read-only.
     * @param id LED device (instance) id
     * @param currentVersion Version read from the device over BLE (MAJOR.MINOR.PATCH)
     * @returns ApiResponseOtaCheckResponse OTA check result
     * @throws ApiError
     */
    public static checkFirmwareUpdate(
        id: number,
        currentVersion?: string,
    ): CancelablePromise<ApiResponseOtaCheckResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/devices/{id}/ota/check',
            path: {
                'id': id,
            },
            query: {
                'currentVersion': currentVersion,
            },
            errors: {
                400: `currentVersion is not MAJOR.MINOR.PATCH, or id is not positive`,
                401: `Missing or invalid JWT`,
                403: `Not a CUSTOMER, or DEVICE_OWNERSHIP_MISMATCH`,
                404: `LED_INSTANCE_NOT_FOUND`,
                409: `DEVICE_NOT_BOUND`,
            },
        });
    }
}
