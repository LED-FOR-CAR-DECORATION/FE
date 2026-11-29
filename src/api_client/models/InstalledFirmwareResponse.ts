/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Firmware recorded as installed on the device (reported by the app, not verified by the server)
 */
export type InstalledFirmwareResponse = {
    /**
     * LED device (instance) id
     */
    deviceId?: number;
    /**
     * Recorded firmware release id
     */
    firmwareId?: number;
    /**
     * Recorded firmware version
     */
    version?: string;
    /**
     * Current status of that release: ACTIVE, SUPERSEDED or DEPRECATED
     */
    firmwareStatus?: InstalledFirmwareResponse.firmwareStatus;
    /**
     * When the recorded firmware last changed
     */
    firmwareUpdatedAt?: string;
};
export namespace InstalledFirmwareResponse {
    /**
     * Current status of that release: ACTIVE, SUPERSEDED or DEPRECATED
     */
    export enum firmwareStatus {
        ACTIVE = 'ACTIVE',
        SUPERSEDED = 'SUPERSEDED',
        DEPRECATED = 'DEPRECATED',
    }
}

