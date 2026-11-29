/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { TagCount } from './TagCount';
import type { TypeCount } from './TypeCount';
/**
 * Facets of the published catalog: count per type, per tag and the price range
 */
export type ProductFacetsResponse = {
    /**
     * Published products matching productType (all types when omitted)
     */
    total?: number;
    /**
     * Published products per type (always over every type, so the type tabs can show their counts)
     */
    types?: Array<TypeCount>;
    /**
     * Published products per tag within productType, most used first
     */
    tags?: Array<TagCount>;
    /**
     * Lowest base price within productType (null when empty)
     */
    minPrice?: number | null;
    /**
     * Highest base price within productType (null when empty)
     */
    maxPrice?: number | null;
};

