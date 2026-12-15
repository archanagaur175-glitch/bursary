import { LoadingPage, SkeletonBlock } from "@/src/ui/loading";

/** The profile form waits for the stored answers before it can be filled in. */
export default function OnboardingLoading() {
  return (
    <LoadingPage label="Loading your profile" width="reading">
      <div className="max-w-2xl">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="mt-3 h-10 w-96 max-w-full" />
        <SkeletonBlock className="mt-4 h-5 w-full max-w-xl" />
      </div>
      <div className="mt-8 space-y-6 rounded-md border border-line bg-surface p-6">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index}>
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="mt-2 h-10 w-full" />
          </div>
        ))}
        <SkeletonBlock className="h-10 w-40" />
      </div>
    </LoadingPage>
  );
}
