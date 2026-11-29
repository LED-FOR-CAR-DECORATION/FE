/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * A firmware release of an LED model
 */
export type FirmwareReleaseResponse = {
    /**
     * Firmware release id
     */
    firmwareId: number;
    /**
     * LED model id
     */
    modelId: number;
    /**
     * LED model name
     */
    modelName: string;
    /**
     * Semantic version
     */
    version: string;
    /**
     * Release status
     */
    status: FirmwareReleaseResponse.status;
    /**
     * Release notes
     */
    changelog: string;
    /**
     * Binary size in bytes
     */
    fileSizeBytes: number;
    /**
     * Lowercase hex SHA-256 of the binary, computed by the server
     */
    sha256: string;
    /**
     * Full name of the admin who uploaded the release
     */
    uploadedBy?: string | null;
    /**
     * Upload time (UTC)
     */
    uploadedAt: string;
    /**
     * Deprecation time (UTC)
     */
    deprecatedAt?: string | null;
    /**
     * Full name of the admin who deprecated the release
     */
    deprecatedBy?: string | null;
    /**
     * Why the release was deprecated
     */
    deprecationReason?: string | null;
    /**
     * Number of customer-bound (BOUND) devices recorded on this release
     */
    installedDeviceCount: number;
};
export namespace FirmwareReleaseResponse {
    /**
     * Release status
     */
    export enum status {
        ACTIVE = 'ACTIVE',
        SUPERSEDED = 'SUPERSEDED',
        DEPRECATED = 'DEPRECATED',
    }
}

