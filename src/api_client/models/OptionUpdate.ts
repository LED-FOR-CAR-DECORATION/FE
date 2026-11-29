/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type OptionUpdate = {
    optionId: number;
    optionLabel?: string;
    basePrice?: number;
    /**
     * Deterministic price calculation modifier applied when an option is selected
     */
    modifierType?: OptionUpdate.modifierType;
    isActive?: boolean;
    displayOrder?: number;
};
export namespace OptionUpdate {
    /**
     * Deterministic price calculation modifier applied when an option is selected
     */
    export enum modifierType {
        FLAT_ADD = 'FLAT_ADD',
        BASE_PERCENT = 'BASE_PERCENT',
        SUBTOTAL_PERCENT = 'SUBTOTAL_PERCENT',
    }
}

