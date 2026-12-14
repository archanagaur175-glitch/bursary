import { LoadingPage, SkeletonBlock, SkeletonCard } from "@/src/ui/loading";

/** Candidates and the profile are read together before anything is ranked. */
export default function MatchesLoading() {
  return (
    <LoadingPage label="Loading your matches">
      <div className="max-w-2xl">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="mt-3 h-10 w-96 max-w-full" />
        <SkeletonBlock className="mt-4 h-5 w-full max-w-xl" />
      </div>
      <div className="mt-8 space-y-3">
        <SkeletonBlock className="h-5 w-56" />
        {Array.from({ length: 4 }, (_, index) => (
          <SkeletonCard key={index} lines={3} />
        ))}
      </div>
    </LoadingPage>
  );
}
