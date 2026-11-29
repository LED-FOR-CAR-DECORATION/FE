/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CharacterVersionResponse } from './CharacterVersionResponse';
import type { DesignerCharacterItem } from './DesignerCharacterItem';
/**
 * Character summary (same shape as the designer list item) plus all its versions, newest first
 */
export type CharacterDetailResponse = {
    /**
     * Character summary, identical to an item of GET /api/management/designer/characters
     */
    character?: DesignerCharacterItem;
    /**
     * All versions, newest first (same items as GET /api/management/characters/{id}/versions)
     */
    versions?: Array<CharacterVersionResponse>;
};

