/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FirmwareReleaseResponse } from './FirmwareReleaseResponse';
/**
 * Result of deprecating a firmware release (DEV-13)
 */
export type DeprecateFirmwareResponse = {
    /**
     * The release, now DEPRECATED
     */
    deprecated: FirmwareReleaseResponse;
    /**
     * The SUPERSEDED release promoted to ACTIVE (highest version of the model), or null when the deprecated release was not ACTIVE or no SUPERSEDED release exists
     */
    newActiveFirmware?: FirmwareReleaseResponse;
    /**
     * Customer-bound (BOUND) devices recorded on the deprecated release; they will be offered the rollback
     */
    affectedDeviceCount: number;
};

