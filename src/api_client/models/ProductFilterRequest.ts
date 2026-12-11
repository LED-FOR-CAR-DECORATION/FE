/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Filter parameters for browsing products in store catalog
 */
export type ProductFilterRequest = {
    /**
     * Filter by product type
     */
    productType?: ProductFilterRequest.productType;
    /**
     * Filter by tag/category name
     */
    categoryTag?: string;
    /**
     * PERF-09: keep products carrying ANY of these tags (repeat the parameter or comma-separate, case-insensitive)
     */
    tags?: Array<string>;
    /**
     * PERF-09: case-insensitive search in product name, description and tag names
     */
    'q'?: string;
    /**
     * Minimum price
     */
    minPrice?: number;
    /**
     * Maximum price
     */
    maxPrice?: number;
    /**
     * PERF-09: sort order (ties broken by product id). Omitted keeps the previous unsorted order
     */
    sort?: ProductFilterRequest.sort;
    /**
     * Page number (0-indexed)
     */
    page?: number;
    /**
     * Page size (1-100)
     */
    size?: number;
};
export namespace ProductFilterRequest {
    /**
     * Filter by product type
     */
    export enum productType {
        LED = 'LED',
        CHARACTER = 'CHARACTER',
        Bundle = 'Bundle',
        SUBSCRIPTION = 'SUBSCRIPTION',
    }
    /**
     * PERF-09: sort order (ties broken by product id). Omitted keeps the previous unsorted order
     */
    export enum sort {
        NEWEST = 'newest',
        PRICE_ASC = 'priceAsc',
        PRICE_DESC = 'priceDesc',
        NAME = 'name',
        NAME_DESC = 'nameDesc',
    }
}

