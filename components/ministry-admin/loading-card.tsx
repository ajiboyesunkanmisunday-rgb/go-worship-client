export function LoadingCard({ label }: { label: string }) {
  return (
    <div role="status" className="surface w-full p-8 text-center text-[14px] text-brand-gray-400">
      {label}
    </div>
  );
}
