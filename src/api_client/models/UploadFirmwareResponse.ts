/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Uploaded firmware release and the previously ACTIVE release it superseded
 */
export type UploadFirmwareResponse = {
    firmwareId: number;
    modelId: number;
    modelName: string;
    version: string;
    status: UploadFirmwareResponse.status;
    changelog: string;
    fileSizeBytes: number;
    /**
     * Lowercase hex SHA-256 computed by the server
     */
    sha256: string;
    uploadedBy?: string | null;
    uploadedAt: string;
    deprecatedAt?: string | null;
    deprecatedBy?: string | null;
    deprecationReason?: string | null;
    installedDeviceCount: number;
    /**
     * Id of the release that was ACTIVE before this upload, now SUPERSEDED
     */
    supersededFirmwareId?: number | null;
};
export namespace UploadFirmwareResponse {
    export enum status {
        ACTIVE = 'ACTIVE',
        SUPERSEDED = 'SUPERSEDED',
        DEPRECATED = 'DEPRECATED',
    }
}

