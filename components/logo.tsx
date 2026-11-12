import Image from "next/image";
import { schoolConfig } from "@/config/school.config";

/** Wordmark + official Belmont Stats logo mark */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="flex items-center gap-3">
      <Image
        src="/images/belmont-stats-logo.png"
        alt={`${schoolConfig.name} Stats Logo`}
        width={size}
        height={size}
        className="shrink-0 object-contain drop-shadow-sm"
        priority
      />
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
