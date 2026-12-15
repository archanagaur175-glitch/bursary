import { LoadingPage, SkeletonBlock, SkeletonCard } from "@/src/ui/loading";

/**
 * The catalogue waits for one database read before it can draw a facet or a
 * row. The skeleton keeps the page's shape so the header, the rail and the
 * results do not jump when the records arrive.
 */
export default function CatalogueLoading() {
  return (
    <LoadingPage label="Loading scholarships">
      <div className="max-w-2xl">
        <SkeletonBlock className="h-4 w-28" />
        <SkeletonBlock className="mt-3 h-10 w-96 max-w-full" />
        <SkeletonBlock className="mt-4 h-5 w-full max-w-xl" />
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="hidden space-y-3 lg:block">
          {Array.from({ length: 6 }, (_, index) => (
            <SkeletonBlock key={index} className="h-9 w-full" />
          ))}
        </div>
        <div className="space-y-3">
          <SkeletonBlock className="h-8 w-48" />
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </div>
    </LoadingPage>
  );
}
