/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Individual physical LED unit metadata to register into warehouse stock
 */
export type StockInLedInstanceItem = {
    /**
     * Unique hardware serial number
     */
    serialNumber: string;
    /**
     * Unique ESP32 MAC address (XX:XX:XX:XX:XX:XX)
     */
    macAddress: string;
    /**
     * Optional manufacturing timestamp in ISO-8601 UTC (defaults to current time)
     */
    manufacturedAt?: string;
};

