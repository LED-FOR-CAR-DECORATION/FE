/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * OTA manifest for one download session
 */
export type OtaManifestResponse = {
    /**
     * Device base (eFuse) MAC, 12 uppercase hex characters without colons
     */
    deviceId?: string;
    /**
     * Nonce the device supplied for this session
     */
    nonce?: string;
    /**
     * Target firmware version
     */
    version?: string;
    /**
     * Lowercase hex SHA-256 of the binary
     */
    sha256?: string;
    /**
     * Binary size in bytes
     */
    size?: number;
};

