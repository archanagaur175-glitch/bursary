import type { Metadata } from "next";

import type { ScholarshipDetail } from "./detail";

/**
 * Per-scholarship document metadata. The canonical path comes from the record's
 * slug, so a renamed title cannot change the address, and the absolute form is
 * resolved by `metadataBase` in the root layout.
 */
export function scholarshipMetadata(detail: ScholarshipDetail): Metadata {
  const path = `/s/${detail.slug}`;
  return {
    title: detail.title,
    description: detail.summary,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: detail.title,
      description: detail.summary,
      url: path,
      siteName: "Bursary",
    },
    twitter: {
      card: "summary_large_image",
      title: detail.title,
      description: detail.summary,
    },
  };
}
