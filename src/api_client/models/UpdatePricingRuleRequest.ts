/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Partial update of a commission pricing rule; null fields keep their current value
 */
export type UpdatePricingRuleRequest = {
    /**
     * Immutable rule code; rejected when it differs from the stored code
     */
    configCode?: string | null;
    /**
     * Rule display name
     */
    configName?: string | null;
    /**
     * Rule helper text
     */
    description?: string | null;
    /**
     * Immutable selection type; rejected when it differs from the stored type
     */
    selectionType?: UpdatePricingRuleRequest.selectionType;
    /**
     * UI component (custom rules only)
     */
    uiType?: UpdatePricingRuleRequest.uiType;
    /**
     * Contributes to the Base bucket (custom rules only)
     */
    isBasePrice?: boolean | null;
    /**
     * Minimum quantity (custom QUANTITY rules only)
     */
    minQuantity?: number | null;
    /**
     * Maximum quantity (custom QUANTITY rules only)
     */
    maxQuantity?: number | null;
    /**
     * Whether a selection is mandatory (custom rules only)
     */
    isRequired?: boolean | null;
    /**
     * Rule active flag; false deactivates a custom rule, true restores a hidden one
     */
    isActive?: boolean | null;
    /**
     * Rule display order
     */
    displayOrder?: number | null;
    /**
     * New parent option (custom rules only, acyclic, max depth 5)
     */
    dependsOnOptionId?: number | null;
    /**
     * true removes the current dependency (custom rules only)
     */
    clearDependsOnOption?: boolean | null;
    /**
     * Updates to existing options
     */
    options?: any[] | null;
    /**
     * Options to append (choice rules only)
     */
    newOptions?: any[] | null;
    /**
     * Options to soft-deactivate
     */
    removedOptionIds?: any[] | null;
};
export namespace UpdatePricingRuleRequest {
    /**
     * Immutable selection type; rejected when it differs from the stored type
     */
    export enum selectionType {
        SINGLE_SELECT = 'SINGLE_SELECT',
        MULTI_SELECT = 'MULTI_SELECT',
        QUANTITY = 'QUANTITY',
        TEXT_INPUT = 'TEXT_INPUT',
    }
    /**
     * UI component (custom rules only)
     */
    export enum uiType {
        RADIO = 'RADIO',
        DROPDOWN = 'DROPDOWN',
        CHECKBOX = 'CHECKBOX',
        NUMBER = 'NUMBER',
        TEXT = 'TEXT',
    }
}

