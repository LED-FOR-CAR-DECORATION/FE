/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { TargetFirmware } from './TargetFirmware';
/**
 * Whether a firmware update or rollback is available for a customer's LED device (DEV-10)
 */
export type OtaCheckResponse = {
    /**
     * LED device (instance) id
     */
    deviceId: number;
    /**
     * Version the device runs: the reported BLE value, else the recorded firmware; null when unknown
     */
    currentVersion?: string | null;
    /**
     * Catalog status of the current version; UNKNOWN when unknown or not a release of the device's model
     */
    currentVersionStatus: OtaCheckResponse.currentVersionStatus;
    /**
     * True when the model has an ACTIVE release whose version differs from the current version
     */
    updateAvailable: boolean;
    /**
     * True when an update is available and the current version is higher than the ACTIVE one or DEPRECATED
     */
    isRollback: boolean;
    /**
     * The ACTIVE release to install; present only when updateAvailable is true
     */
    targetFirmware?: TargetFirmware;
};
export namespace OtaCheckResponse {
    /**
     * Catalog status of the current version; UNKNOWN when unknown or not a release of the device's model
     */
    export enum currentVersionStatus {
        ACTIVE = 'ACTIVE',
        SUPERSEDED = 'SUPERSEDED',
        DEPRECATED = 'DEPRECATED',
        UNKNOWN = 'UNKNOWN',
    }
}

