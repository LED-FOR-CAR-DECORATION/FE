/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Customer selection for a single active commission pricing rule
 */
export type SelectedOptionItem = {
    /**
     * Pricing config rule identifier
     */
    configId: number;
    /**
     * Selected option identifiers for SINGLE_SELECT or MULTI_SELECT rules; optional for QUANTITY/TEXT_INPUT
     */
    optionIds?: Array<number>;
    /**
     * Numeric quantity value for QUANTITY rules within [minQuantity, maxQuantity]
     */
    quantity?: number | null;
    /**
     * Custom textual value for TEXT_INPUT rules
     */
    textValue?: string | null;
};

