/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Physical LED unit
 */
export type Device = {
    instanceId?: number;
    modelId?: number;
    modelName?: string;
    serialNumber?: string;
    macAddress?: string;
    status?: string;
    /**
     * Order line the unit is linked to (null for candidates)
     */
    orderItemId?: number | null;
};

