/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type NewOption = {
    optionLabel: string;
    basePrice: number;
    matrixDimensions?: string;
    /**
     * Deterministic price calculation modifier applied when an option is selected
     */
    modifierType?: NewOption.modifierType;
};
export namespace NewOption {
    /**
     * Deterministic price calculation modifier applied when an option is selected
     */
    export enum modifierType {
        FLAT_ADD = 'FLAT_ADD',
        BASE_PERCENT = 'BASE_PERCENT',
        SUBTOTAL_PERCENT = 'SUBTOTAL_PERCENT',
    }
}

