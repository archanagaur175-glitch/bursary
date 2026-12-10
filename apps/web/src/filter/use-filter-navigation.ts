"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

import type { ScholarshipFilter } from "@bursary/schema";

import { serializeFilter } from "../search/url";

/**
 * Pushes a filter to the URL and lets the server re-render the results.
 *
 * The URL is the single source of truth (D029), so no local copy of the filter
 * is kept: the next render reads what the link says, which also makes the back
 * button walk through filter states.
 */
export function useFilterNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const go = useCallback(
    (filter: ScholarshipFilter, destination: string = pathname) => {
      const query = serializeFilter(filter);
      startTransition(() => {
        router.push(query ? `${destination}?${query}` : destination, { scroll: false });
      });
    },
    [pathname, router],
  );

  return { go, pending };
}
