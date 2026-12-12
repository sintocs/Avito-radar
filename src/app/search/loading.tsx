import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <div aria-busy="true" aria-label="Загружаем результаты поиска">
      <section className="border-b border-border bg-surface/40">
        <div className="container-page py-8">
          <Skeleton className="h-6 w-32 rounded-full" />
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_29rem] lg:items-end">
            <div>
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-3 h-10 w-3/4" />
              <SkeletonText lines={2} className="mt-4 max-w-lg" />
            </div>
            <Skeleton className="h-14 w-full rounded-full" />
          </div>
        </div>
      </section>
      <div className="container-page py-8">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Skeleton className="hidden h-[36rem] rounded-3xl lg:block" />
          <div>
            <Skeleton className="h-24 w-full rounded-2xl" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-11 w-28 rounded-full" />
              <Skeleton className="h-11 w-52 rounded-full" />
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="overflow-hidden rounded-3xl border border-border bg-surface">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-4 w-1/2" />
                    <SkeletonText lines={2} />
                    <Skeleton className="h-14 w-full rounded-2xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
