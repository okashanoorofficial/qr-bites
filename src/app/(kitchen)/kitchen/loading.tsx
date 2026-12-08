import { KitchenSkeleton } from "@/components/shared/Skeletons";

export default function KitchenLoading() {
  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px]">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Kitchen Display
        </h1>
        <KitchenSkeleton />
      </div>
    </main>
  );
}
