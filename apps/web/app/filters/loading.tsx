import { LoadingPage, SkeletonBlock, SkeletonCard } from "@/src/ui/loading";

/** The saved filters and their last digest line are read in parallel. */
export default function FiltersLoading() {
  return (
    <LoadingPage label="Loading your saved filters" width="reading">
      <div className="max-w-2xl">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="mt-3 h-10 w-80 max-w-full" />
        <SkeletonBlock className="mt-4 h-5 w-full max-w-xl" />
      </div>
      <div className="mt-8 space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <SkeletonCard key={index} lines={2} />
        ))}
      </div>
    </LoadingPage>
  );
}
