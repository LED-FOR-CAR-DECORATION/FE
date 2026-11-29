/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Components } from './Components';
import type { EndpointItem } from './EndpointItem';
import type { InstanceInfo } from './InstanceInfo';
import type { Overview } from './Overview';
import type { WindowInfo } from './WindowInfo';
/**
 * Live API traffic, latency, errors and component health for the backend instance that served the request
 */
export type LiveSystemMetricsResponse = {
    /**
     * When this response was built
     */
    generatedAt?: string;
    window?: WindowInfo;
    instance?: InstanceInfo;
    overview?: Overview;
    /**
     * Endpoints with traffic in the window, sorted by the requested field and capped at limit
     */
    endpoints?: Array<EndpointItem>;
    components?: Components;
};

