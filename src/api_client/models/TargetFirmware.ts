/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Firmware release the device should install
 */
export type TargetFirmware = {
    /**
     * Firmware release id
     */
    firmwareId: number;
    /**
     * Semantic version
     */
    version: string;
    /**
     * Release notes
     */
    changelog?: string | null;
    /**
     * Binary size in bytes
     */
    fileSizeBytes: number;
    /**
     * Lowercase hex SHA-256 the device verifies before switching partitions (BR-FL4-02)
     */
    sha256: string;
};

