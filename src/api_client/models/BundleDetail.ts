/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BundleItemDetail } from './BundleItemDetail';
/**
 * Bundle package details and included LED/Character components
 */
export type BundleDetail = {
    /**
     * Bundle identifier
     */
    BundleId: number;
    /**
     * Bundle promotional title
     */
    BundleName: string;
    /**
     * Detailed description of the Bundle package
     */
    description?: string | null;
    /**
     * Combined original price of components before discount in VND
     */
    originalPrice?: number | null;
    /**
     * Promotional Bundle selling price in VND
     */
    BundlePrice?: number | null;
    /**
     * ISO-8601 UTC Bundle campaign start timestamp
     */
    startAt?: string | null;
    /**
     * ISO-8601 UTC Bundle campaign end timestamp
     */
    endAt?: string | null;
    /**
     * Itemized hardware and digital components included in this Bundle
     */
    items: Array<BundleItemDetail>;
};

