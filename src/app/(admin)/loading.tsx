import { LoadingBlock } from "@/components/shared/loading-block";

export default function AdminLoading() {
  return (
    <div className="py-2">
      <LoadingBlock rows={6} />
    </div>
  );
}
