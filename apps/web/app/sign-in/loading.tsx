import { LoadingPage, SkeletonBlock } from "@/src/ui/loading";

/** The sign-in page checks the session before it decides which form to show. */
export default function SignInLoading() {
  return (
    <LoadingPage label="Loading sign-in" width="narrow">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="mt-3 h-10 w-72 max-w-full" />
      <SkeletonBlock className="mt-4 h-5 w-full" />
      <div className="mt-8 space-y-5">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index}>
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="mt-2 h-10 w-full" />
          </div>
        ))}
        <SkeletonBlock className="h-10 w-40" />
      </div>
    </LoadingPage>
  );
}
