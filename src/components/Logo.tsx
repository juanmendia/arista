export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg text-sm ${
          light ? "bg-white/15 text-white" : "bg-graphite text-white"
        }`}
      >
        A
      </span>
      <span className={light ? "text-white" : "text-graphite"}>Arista</span>
    </span>
  );
}
