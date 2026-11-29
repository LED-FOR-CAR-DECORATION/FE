/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { SessionFirmware } from './SessionFirmware';
/**
 * One-time OTA download session; the app passes the token to the device over BLE (ota_start)
 */
export type OtaSessionResponse = {
    /**
     * Session id
     */
    sessionId: number;
    /**
     * Single-use download token, 64 lowercase hex characters. Shown only in this response.
     */
    token: string;
    /**
     * When the token stops working (UTC), 10 minutes after issue
     */
    expiresAt: string;
    /**
     * Firmware the device will download
     */
    firmware: SessionFirmware;
};

