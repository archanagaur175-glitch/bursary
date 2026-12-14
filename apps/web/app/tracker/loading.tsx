import { LoadingPage, SkeletonBlock, SkeletonCard } from "@/src/ui/loading";

/** A board is four reads: the applications and then their children. */
export default function TrackerLoading() {
  return (
    <LoadingPage label="Loading your tracker">
      <div className="max-w-2xl">
        <SkeletonBlock className="h-4 w-28" />
        <SkeletonBlock className="mt-3 h-10 w-96 max-w-full" />
        <SkeletonBlock className="mt-4 h-5 w-full max-w-xl" />
      </div>
      <SkeletonBlock className="mt-6 h-8 w-40" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, column) => (
          <div key={column} className="space-y-3">
            <SkeletonBlock className="h-6 w-24" />
            <SkeletonCard lines={1} />
            <SkeletonCard lines={1} />
          </div>
        ))}
      </div>
    </LoadingPage>
  );
}
