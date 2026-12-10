export function LoadingCard({ label }: { label: string }) {
  return (
    <div role="status" className="w-full rounded-[14px] bg-white p-8 text-center text-[14px] text-brand-gray-400">
      {label}
    </div>
  );
}
