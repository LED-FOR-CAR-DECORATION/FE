/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Created character payload
 */
export type CreateCharacterResponse = {
    /**
     * Unique character identifier
     */
    characterId?: number;
    /**
     * Display name of the graphic character
     */
    characterName?: string;
    /**
     * Detailed character description
     */
    description?: string;
    /**
     * Character type classification (STORE or COMMISSION)
     */
    characterType?: CreateCharacterResponse.characterType;
    /**
     * Optional linked commission ID when characterType is COMMISSION
     */
    commissionId?: number | null;
    /**
     * Employee ID of the creator designer
     */
    creatorEmployeeId?: number;
    /**
     * Timestamp when character was created
     */
    createdAt?: string;
};
export namespace CreateCharacterResponse {
    /**
     * Character type classification (STORE or COMMISSION)
     */
    export enum characterType {
        STORE = 'STORE',
        COMMISSION = 'COMMISSION',
    }
}

