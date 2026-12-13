/**
 * `@bursary/schema` — the only place shared contracts live.
 *
 * Every consumer (database, pipeline, web app) imports enums, Zod schemas and
 * inferred types from here so a field can never drift between layers.
 */
export * from "./enums.js";
export * from "./common.js";
export * from "./evidence.js";
export * from "./eligibility.js";
export * from "./scholarship.js";
export * from "./filter.js";
export * from "./profile.js";
export * from "./application.js";
export * from "./saved-filter.js";
export * from "./tracker.js";
export * from "./pipeline.js";
