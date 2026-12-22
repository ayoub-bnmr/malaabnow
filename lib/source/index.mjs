// One data source, chosen in one place. Pages only ever call these functions.
import * as espn from './espn.mjs';

const PROVIDERS = { espn };
const ACTIVE = process.env.KOORA_SOURCE || 'espn';

export const source = PROVIDERS[ACTIVE] || PROVIDERS.espn;
export const sourceId = source.id;
export const sourceLabel = source.label;
export const sourceLicence = source.licence;
