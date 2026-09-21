import { schoolConfig } from "@/config/school.config";

/** Wordmark + logo mark per docs/v1/v1-design.md "Brand" — no image asset yet, so the mark is always the "B" badge. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className="flex shrink-0 items-center justify-center rounded-full border-4 border-maroon bg-navy font-mono font-extrabold text-white shadow-lg"
        style={{ width: size, height: size, fontSize: size * 0.5 }}
      >
        B
      </span>
      <span className="athletic-title flex flex-col items-start leading-tight font-bold tracking-widest">
        <span className="-mb-1 font-mono text-[9px] font-extrabold tracking-widest text-amber">
          {schoolConfig.mascot}
        </span>
        <span>
          {schoolConfig.name.toUpperCase()}{" "}
          <span className="text-maroon-light">Stats</span>
        </span>
      </span>
    </span>
  );
}
