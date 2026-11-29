/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Request a one-time OTA download session for a device (DEV-21)
 */
export type CreateOtaSessionRequest = {
    /**
     * The model's ACTIVE firmware release, as returned by the OTA check
     */
    firmwareId: number;
    /**
     * Nonce the device returned from get_ota_info: exactly 32 lowercase hex characters
     */
    nonce: string;
};

