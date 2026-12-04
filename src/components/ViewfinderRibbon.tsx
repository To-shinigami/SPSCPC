export function ViewfinderRibbon() {
  return (
    <div
      aria-label="Camera viewfinder exposure scale"
      className="relative z-20 mt-3 px-3.5 sm:px-6 lg:px-10"
    >
      <div className="max-w-7xl mx-auto px-5 h-9 rounded-full bg-[var(--surface-tint)] border border-[var(--hairline)] backdrop-blur-md flex items-center justify-between gap-4 font-mono text-[11px] tabular-nums tracking-[0.06em] text-[var(--muted)] select-none overflow-hidden">
        {/* Left: Optical Exposure Readout */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <span>1/250</span>
          <span aria-hidden="true" className="text-[var(--divider-tick)]">·</span>
          <span>F2.8</span>
          <span aria-hidden="true" className="text-[var(--divider-tick)]">·</span>
          <span>ISO 200</span>
        </div>

        {/* Center: Rangefinder Exposure Meter Scale */}
        <div
          aria-hidden="true"
          className="hidden sm:flex items-center gap-2.5 lg:gap-3.5 text-[11px] tracking-normal whitespace-nowrap shrink-0"
        >
          <span className="hidden md:inline opacity-70">-3</span>
          <span className="hidden md:inline text-[var(--divider-tick)]">· ·</span>
          <span className="hidden md:inline text-[var(--divider-tick)]">|</span>
          <span className="opacity-80">-2</span>
          <span className="text-[var(--divider-tick)]">· ·</span>
          <span className="text-[var(--divider-tick)]">|</span>
          <span className="opacity-90">-1</span>
          <span className="text-[var(--divider-tick)]">· ·</span>
          <span className="text-[var(--divider-tick)]">|</span>

          <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)] px-1">
            <span>0</span>
            <span className="text-[8px] leading-none">▲</span>
          </span>

          <span className="text-[var(--divider-tick)]">|</span>
          <span className="text-[var(--divider-tick)]">· ·</span>
          <span className="opacity-90">+1</span>
          <span className="text-[var(--divider-tick)]">|</span>
          <span className="text-[var(--divider-tick)]">· ·</span>
          <span className="opacity-80">+2</span>
          <span className="hidden md:inline text-[var(--divider-tick)]">|</span>
          <span className="hidden md:inline text-[var(--divider-tick)]">· ·</span>
          <span className="hidden md:inline opacity-70">+3</span>
        </div>

        {/* Compact Mobile Center Meter */}
        <div
          aria-hidden="true"
          className="flex sm:hidden items-center gap-1.5 text-[10px] tracking-normal whitespace-nowrap shrink-0"
        >
          <span className="opacity-70">-1</span>
          <span className="text-[var(--divider-tick)]">|</span>
          <span className="font-medium text-[var(--accent)]">0 ▲</span>
          <span className="text-[var(--divider-tick)]">|</span>
          <span className="opacity-70">+1</span>
        </div>

        {/* Right: Club Motto */}
        <div className="hidden lg:flex items-center gap-2 tracking-[0.14em] text-[10.5px] whitespace-nowrap shrink-0">
          <span>CREATE</span>
          <span aria-hidden="true" className="text-[var(--divider-tick)]">·</span>
          <span>CAPTURE</span>
          <span aria-hidden="true" className="text-[var(--divider-tick)]">·</span>
          <span>COMMUNICATE</span>
        </div>
      </div>
    </div>
  );
}
