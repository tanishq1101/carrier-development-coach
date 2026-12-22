export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="h-9 w-2/5 rounded-md bg-sunk" />
      <div className="mt-3 h-5 w-3/5 rounded-md bg-sunk" />
      <div className="mt-10 h-36 rounded-lg bg-sunk" />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-lg bg-sunk" />
        <div className="h-72 rounded-lg bg-sunk" />
      </div>
    </div>
  );
}
