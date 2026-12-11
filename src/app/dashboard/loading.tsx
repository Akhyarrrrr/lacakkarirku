export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="h-7 w-40 rounded bg-paper-sunk" />
      <div className="mt-6 h-[420px] border-2 border-rule-soft bg-paper-raised" />
    </div>
  );
}
