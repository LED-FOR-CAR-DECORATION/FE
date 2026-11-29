/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Pagination and filters for the firmware release catalog (DEV-11), combined with AND.
 */
export type FirmwareFilterRequest = {
    /**
     * Zero-based page index
     */
    page?: number;
    /**
     * Items per page (1 to 100)
     */
    size?: number;
    /**
     * Only releases of this LED model
     */
    modelId?: number;
    /**
     * Only releases in this status (ACTIVE, SUPERSEDED, DEPRECATED)
     */
    status?: FirmwareFilterRequest.status;
};
export namespace FirmwareFilterRequest {
    /**
     * Only releases in this status (ACTIVE, SUPERSEDED, DEPRECATED)
     */
    export enum status {
        ACTIVE = 'ACTIVE',
        SUPERSEDED = 'SUPERSEDED',
        DEPRECATED = 'DEPRECATED',
    }
}

