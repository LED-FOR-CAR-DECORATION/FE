/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Payload to create a new graphic character catalog entry
 */
export type CreateCharacterRequest = {
    /**
     * Display name of the graphic character
     */
    characterName: string;
    /**
     * Optional detailed character description
     */
    description?: string;
    /**
     * Purpose of this character: STORE for commercial catalog sale, COMMISSION for custom commission work
     */
    characterType?: CreateCharacterRequest.characterType;
    /**
     * Optional linked commission ID (only valid when characterType is COMMISSION)
     */
    commissionId?: number | null;
};
export namespace CreateCharacterRequest {
    /**
     * Purpose of this character: STORE for commercial catalog sale, COMMISSION for custom commission work
     */
    export enum characterType {
        STORE = 'STORE',
        COMMISSION = 'COMMISSION',
    }
}

