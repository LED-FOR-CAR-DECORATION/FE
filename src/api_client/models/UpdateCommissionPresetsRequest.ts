/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Preset } from './Preset';
/**
 * Commission presets and the CUSTOM base mode to create or replace, keyed by tierCode
 */
export type UpdateCommissionPresetsRequest = {
    /**
     * Tiers to create or replace; tiers not listed are unchanged
     */
    presets: Array<Preset>;
};

