import type { Release } from "./types";
import data from "./devReleases.json";

/**
 * API changelog entries, one per product and version, verified against the yearly
 * release-notes pages on developer.okta.com. Validated and hash-locked like releases.json.
 */
export const DEV_SNAPSHOT_DATE: string = data.snapshotDate;
export const DEV_RELEASES: Release[] = data.releases as Release[];
