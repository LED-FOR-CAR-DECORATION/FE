/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BundleItemDetail } from './BundleItemDetail';
/**
 * Managed store Bundle detail payload including resolved component items
 */
export type ManagedBundleDetailResponse = {
    BundleId?: number;
    productId?: number;
    BundleName?: string;
    description?: string;
    thumbnailUrl?: string;
    galleryUrls?: Array<string>;
    originalPrice?: number;
    BundlePrice?: number;
    status?: string;
    tagIds?: Array<number>;
    items?: Array<BundleItemDetail>;
};

