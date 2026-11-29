/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { SpecAttributeRequest } from './SpecAttributeRequest';
/**
 * Hardware canvas dimensions and ordered specification attributes
 */
export type LedSpecRequest = {
    /**
     * LED matrix canvas width in pixels
     */
    widthPx: number;
    /**
     * LED matrix canvas height in pixels
     */
    heightPx: number;
    /**
     * Ordered list of key-value technical specifications
     */
    attributes?: Array<SpecAttributeRequest>;
};

