/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Summary of the ACTIVE firmware release of an LED model
 */
export type ActiveFirmwareSummary = {
    /**
     * Firmware release identifier
     */
    firmwareId: number;
    /**
     * Semantic firmware version
     */
    version: string;
    /**
     * When the release was uploaded (UTC)
     */
    uploadedAt: string;
    /**
     * Number of customer-bound (BOUND) devices whose recorded firmware is this release
     */
    installedDeviceCount: number;
};

