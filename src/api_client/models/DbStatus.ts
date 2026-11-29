/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DbStatus = {
    status?: DbStatus.status;
    activeConnections?: number;
    idleConnections?: number;
    pendingConnections?: number;
};
export namespace DbStatus {
    export enum status {
        UP = 'UP',
        DOWN = 'DOWN',
        OUT_OF_SERVICE = 'OUT_OF_SERVICE',
        UNKNOWN = 'UNKNOWN',
    }
}

