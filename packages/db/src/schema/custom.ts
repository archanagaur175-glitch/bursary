import { customType } from "drizzle-orm/pg-core";

/** `tsvector` has no native Drizzle column, so map it as text. */
export const tsvector = customType<{ data: string; driverData: string }>({
  dataType() {
    return "tsvector";
  },
});
