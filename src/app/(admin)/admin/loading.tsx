import { AdminSkeleton } from "@/components/shared/Skeletons";

export default function AdminLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8" aria-busy="true">
      <AdminSkeleton />
    </div>
  );
}
