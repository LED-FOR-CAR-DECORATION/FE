/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseDeliveryDetail } from '../models/ApiResponseDeliveryDetail';
import type { ApiResponseDispatchOrderResponse } from '../models/ApiResponseDispatchOrderResponse';
import type { ApiResponseLinkOrderFulfillmentDeviceResponse } from '../models/ApiResponseLinkOrderFulfillmentDeviceResponse';
import type { ApiResponseListStaffOrderSummaryItem } from '../models/ApiResponseListStaffOrderSummaryItem';
import type { ApiResponseMapOrderStatusLong } from '../models/ApiResponseMapOrderStatusLong';
import type { ApiResponseOrderFulfillmentOptionsResponse } from '../models/ApiResponseOrderFulfillmentOptionsResponse';
import type { ApiResponseStaffOrderDetailResponse } from '../models/ApiResponseStaffOrderDetailResponse';
import type { ApiResponseStaffOrderStatusResponse } from '../models/ApiResponseStaffOrderStatusResponse';
import type { ApiResponseVoid } from '../models/ApiResponseVoid';
import type { DispatchOrderRequest } from '../models/DispatchOrderRequest';
import type { LinkOrderFulfillmentDeviceRequest } from '../models/LinkOrderFulfillmentDeviceRequest';
import type { StaffOrderFilterRequest } from '../models/StaffOrderFilterRequest';
import type { UpdateStaffOrderDeliveryAddressRequest } from '../models/UpdateStaffOrderDeliveryAddressRequest';
import type { UpdateStaffOrderStatusRequest } from '../models/UpdateStaffOrderStatusRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class StaffOrderFulfillmentService {
    /**
     * Scan & Link LED Instance to Order Item
     * Links a physical LED hardware unit (by Serial Number) to a specific order line item and marks it IN_TRANSIT without binding or activating warranty.
     * @param id Order ID
     * @param requestBody
     * @returns ApiResponseLinkOrderFulfillmentDeviceResponse OK
     * @throws ApiError
     */
    public static linkDevice(
        id: number,
        requestBody: LinkOrderFulfillmentDeviceRequest,
    ): CancelablePromise<ApiResponseLinkOrderFulfillmentDeviceResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/staff/orders/{id}/fulfillment-devices',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Dispatch physical order to AhaMove
     * Dispatches an eligible PROCESSING or PARTIALLY_FULFILLED physical order to AhaMove, saves tracking metadata on order_delivery (ASSIGNED), and transitions order status to SHIPPING.
     * @param id Numeric purchase order identifier
     * @param requestBody
     * @returns ApiResponseDispatchOrderResponse Order dispatched to AhaMove successfully
     * @throws ApiError
     */
    public static dispatchOrder(
        id: number,
        requestBody: DispatchOrderRequest,
    ): CancelablePromise<ApiResponseDispatchOrderResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/management/staff/orders/{id}/dispatch',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request: invalid path id, malformed JSON, invalid dispatch fields, or AhaMove 400 validation error`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
                404: `Not Found: order does not exist or AhaMove service was not found`,
                406: `Not Acceptable: rejected by AhaMove business rules (e.g., NOT_ENOUGH_CREDIT, INVALID_DELIVERY_AREA, INVALID_SERVICE_HOUR)`,
                409: `Conflict: order status/delivery is not eligible for dispatch or duplicate tracking conflict`,
                500: `Internal server error`,
                503: `Service Unavailable: AhaMove partner credentials/config missing or AhaMove service unavailable`,
            },
        });
    }
    /**
     * Update order fulfillment status
     * Manually transitions an order across staff-permitted lifecycle transitions: PENDING_PAYMENT -> CANCELED (accepts CANCELLED alias and restores LED hardware stocks), DELIVERY_FAILED -> PROCESSING (when redelivery attempts remain, max 2 redeliveries), and DELIVERY_FAILED -> REFUNDED (restores LED stocks, releases linked LED instances back to IN_STOCK, revokes owned characters, and marks delivery RETURNED).
     * @param id Numeric purchase order identifier
     * @param requestBody
     * @returns ApiResponseStaffOrderStatusResponse Order status transitioned successfully
     * @throws ApiError
     */
    public static updateOrderStatus(
        id: number,
        requestBody: UpdateStaffOrderStatusRequest,
    ): CancelablePromise<ApiResponseStaffOrderStatusResponse> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/staff/orders/{id}/status',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request: invalid path id, malformed JSON, or unsupported target status`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
                404: `Not Found: order does not exist`,
                409: `Conflict: order status cannot transition from its current state to the requested target state`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Update order delivery contact and address
     * Allows staff to update recipient name, phone number, street address, and optional WGS84 coordinates for orders in PENDING_PAYMENT, PROCESSING, PARTIALLY_FULFILLED, or DELIVERY_FAILED status without an active shipment.
     * @param id Numeric purchase order identifier
     * @param requestBody
     * @returns ApiResponseDeliveryDetail OK
     * @throws ApiError
     */
    public static updateDeliveryAddress(
        id: number,
        requestBody: UpdateStaffOrderDeliveryAddressRequest,
    ): CancelablePromise<ApiResponseDeliveryDetail> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/management/staff/orders/{id}/delivery-address',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * List staff order fulfillment queue
     * Retrieves a paginated queue of physical LED fulfillment orders (requiring an order_delivery record), sorted by createdAt descending. Defaults to status in (PROCESSING, PARTIALLY_FULFILLED) when status filter is omitted, and supports filtering by order status, latest payment status, and delivery status.
     * @param request
     * @returns ApiResponseListStaffOrderSummaryItem Paginated fulfillment queue retrieved successfully
     * @throws ApiError
     */
    public static listOrders1(
        request: StaffOrderFilterRequest,
    ): CancelablePromise<ApiResponseListStaffOrderSummaryItem> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/staff/orders',
            query: {
                'request': request,
            },
            errors: {
                400: `Bad Request: invalid pagination or status filter enum`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * View order fulfillment detail
     * Retrieves detailed fulfillment information for any order by ID, including IAM customer contact summary, snapshotted delivery address/tracking, purchased line items, and payment reconciliation summary (excluding customer VietQR retry fields).
     * @param id Numeric purchase order identifier
     * @returns ApiResponseStaffOrderDetailResponse Order detail retrieved successfully
     * @throws ApiError
     */
    public static getOrderDetail1(
        id: number,
    ): CancelablePromise<ApiResponseStaffOrderDetailResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/staff/orders/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Bad Request: invalid or non-positive order id path parameter`,
                401: `Unauthorized: missing, expired, or invalid JWT authentication token`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
                404: `Not Found: order does not exist`,
                500: `Internal server error`,
            },
        });
    }
    /**
     * Get device-linking options of an order
     * For each order line carrying LED hardware: required and linked unit counts, allowed LED models, linked devices, and IN_STOCK candidates of those models (capped per model, with the uncapped in-stock total).
     * @param id Numeric purchase order identifier
     * @returns ApiResponseOrderFulfillmentOptionsResponse Fulfillment options retrieved successfully
     * @throws ApiError
     */
    public static getFulfillmentOptions(
        id: number,
    ): CancelablePromise<ApiResponseOrderFulfillmentOptionsResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/staff/orders/{id}/fulfillment-options',
            path: {
                'id': id,
            },
            errors: {
                401: `Unauthorized`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
                404: `Not Found: order does not exist`,
            },
        });
    }
    /**
     * Count staff orders by status
     * Returns the number of physical fulfillment orders (orders with an order_delivery record, same scope as the list) for every order status, including statuses with 0 orders.
     * @returns ApiResponseMapOrderStatusLong Counts retrieved successfully
     * @throws ApiError
     */
    public static countOrdersByStatus(): CancelablePromise<ApiResponseMapOrderStatusLong> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/management/staff/orders/status-counts',
            errors: {
                401: `Unauthorized`,
                403: `Forbidden: caller is not an active internal STAFF, MANAGER, or ADMIN account`,
            },
        });
    }
    /**
     * Unlink LED Instance from Order
     * Unlinks a previously scanned LED hardware unit from an order and returns its status back to IN_STOCK.
     * @param id Order ID
     * @param instanceId LED instance ID
     * @returns ApiResponseVoid OK
     * @throws ApiError
     */
    public static unlinkDevice(
        id: number,
        instanceId: number,
    ): CancelablePromise<ApiResponseVoid> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/management/staff/orders/{id}/fulfillment-devices/{instanceId}',
            path: {
                'id': id,
                'instanceId': instanceId,
            },
        });
    }
}
