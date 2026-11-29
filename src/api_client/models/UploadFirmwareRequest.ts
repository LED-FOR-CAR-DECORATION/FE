/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * multipart/form-data payload for uploading a firmware release (DEV-12)
 */
export type UploadFirmwareRequest = {
    /**
     * ESP32 firmware image (.bin); must start with the 0xE9 magic byte
     */
    file: Blob;
    /**
     * Target LED model id (DEPRECATED models are allowed)
     */
    modelId: number;
    /**
     * Semantic version MAJOR.MINOR.PATCH, higher than every existing version of the model
     */
    version: string;
    /**
     * Release notes shown to admins and customers
     */
    changelog: string;
};

