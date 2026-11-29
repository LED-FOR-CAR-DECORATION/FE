/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ContentDisposition } from './ContentDisposition';
import type { HttpMethod } from './HttpMethod';
import type { HttpRange } from './HttpRange';
import type { MediaType } from './MediaType';
export type HttpHeaders = {
    empty?: boolean;
    location?: string;
    host?: {
        address?: {
            hostAddress?: string;
            address?: string;
            hostName?: string;
            linkLocalAddress?: boolean;
            multicastAddress?: boolean;
            anyLocalAddress?: boolean;
            loopbackAddress?: boolean;
            siteLocalAddress?: boolean;
            mcglobal?: boolean;
            mcnodeLocal?: boolean;
            mclinkLocal?: boolean;
            mcsiteLocal?: boolean;
            mcorgLocal?: boolean;
            canonicalHostName?: string;
        };
        port?: number;
        unresolved?: boolean;
        hostName?: string;
        hostString?: string;
    };
    all?: Record<string, string>;
    lastModified?: number;
    date?: number;
    contentLength?: number;
    connection?: Array<string>;
    ifModifiedSince?: number;
    contentType?: MediaType;
    origin?: string;
    range?: Array<HttpRange>;
    contentDisposition?: ContentDisposition;
    acceptCharset?: Array<string>;
    cacheControl?: string;
    contentLanguage?: string;
    etag?: string;
    acceptLanguage?: Array<{
        range?: string;
        weight?: number;
    }>;
    basicAuth?: string;
    acceptPatch?: Array<MediaType>;
    ifNoneMatch?: Array<string>;
    bearerAuth?: string;
    allow?: Array<HttpMethod>;
    pragma?: string;
    upgrade?: string;
    accept?: Array<MediaType>;
    vary?: Array<string>;
    ifMatch?: Array<string>;
    expires?: number;
    acceptLanguageAsLocales?: Array<string>;
    accessControlMaxAge?: number;
    ifUnmodifiedSince?: number;
    accessControlAllowCredentials?: boolean;
    accessControlRequestHeaders?: Array<string>;
    accessControlRequestMethod?: HttpMethod;
    accessControlAllowMethods?: Array<HttpMethod>;
    accessControlExposeHeaders?: Array<string>;
    accessControlAllowHeaders?: Array<string>;
    accessControlAllowOrigin?: string;
};

