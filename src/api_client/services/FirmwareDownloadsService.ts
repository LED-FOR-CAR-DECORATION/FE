/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { OtaManifestResponse } from '../models/OtaManifestResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class FirmwareDownloadsService {
    /**
     * Fetch the OTA manifest (DEV-22)
     * Called by the LED device, not the app. The path token is the one-time token from DEV-21 and the only credential. Returns the device's base MAC, the session nonce and the target firmware's version, SHA-256 and size so the device can confirm the update is meant for it. Always sent with Content-Length and under 2 KB. Repeat calls within the 10-minute window are allowed. An unknown, expired or revoked token, or a device that is no longer BOUND, all return the same 404.
     * @param token One-time 64-hex OTA token
     * @returns OtaManifestResponse Manifest
     * @throws ApiError
     */
    public static getManifest(
        token: string,
    ): CancelablePromise<OtaManifestResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/firmware/downloads/{token}/manifest',
            path: {
                'token': token,
            },
            errors: {
                404: `OTA_SESSION_NOT_FOUND`,
            },
        });
    }
    /**
     * Download the firmware binary (DEV-23)
     * Called by the LED device, not the app. Same token rules as the manifest. Streams the binary from private storage through the backend as application/octet-stream with Content-Length equal to the file size; never redirects. Up to 3 attempts per session within the 10-minute window; further attempts, and any unknown, expired, revoked or unbound token, return the same 404.
     * @param token One-time 64-hex OTA token
     * @returns any Firmware binary
     * @throws ApiError
     */
    public static getBinary(
        token: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/firmware/downloads/{token}/binary',
            path: {
                'token': token,
            },
            errors: {
                404: `OTA_SESSION_NOT_FOUND`,
                500: `STORAGE_SERVICE_ERROR: the stored binary is missing or does not match the release`,
            },
        });
    }
}
