/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Firmware release bound to the session
 */
export type SessionFirmware = {
    firmwareId: number;
    version: string;
    fileSizeBytes: number;
    /**
     * Lowercase hex SHA-256 the device verifies
     */
    sha256: string;
};

