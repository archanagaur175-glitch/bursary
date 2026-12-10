import type { ScholarshipStatus } from "@bursary/schema";

import { formatDate, STATUS_LABELS } from "../search/labels";
import { Badge, type BadgeTone } from "../ui/badge";

/** Status colours follow meaning, not decoration: open is good, closed is not. */
export function statusTone(status: string): BadgeTone {
  switch (status as ScholarshipStatus) {
    case "active":
      return "success";
    case "upcoming":
    case "rolling":
      return "accent";
    case "expected":
    case "unverified":
      return "warn";
    case "closed":
      return "danger";
    default:
      return "neutral";
  }
}

export function StatusBadge({ status }: { readonly status: string }) {
  return (
    <Badge tone={statusTone(status)}>{STATUS_LABELS[status as ScholarshipStatus] ?? status}</Badge>
  );
}

/**
 * `Verified` means the provider's page was checked and stamped; the date is in
 * the title and repeated in the card footer so a hover is not the only source.
 */
export function VerificationBadge({ lastVerifiedAt }: { readonly lastVerifiedAt: string | null }) {
  if (lastVerifiedAt === null) return <Badge tone="warn">Unverified</Badge>;
  return (
    <Badge tone="success" title={`Source checked ${formatDate(lastVerifiedAt)}`}>
      Verified
    </Badge>
  );
}
