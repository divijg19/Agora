interface ModeToggleProps {
  value: "manual" | "auto";
  onChange: (v: "manual" | "auto") => void;
}

export function ModeToggle({ value, onChange }: ModeToggleProps) {
  return (
    <div className="inline-flex max-w-full flex-wrap justify-center items-center gap-2 bg-black/50 p-1 rounded-md border border-white/10">
      <button
        type="button"
        aria-pressed={value === "manual"}
        onClick={() => onChange("manual")}
        className={`px-2 min-h-11 text-sm font-bold uppercase rounded-sm transition-colors ${
          value === "manual" ? "bg-white text-black" : "text-white/70"
        }`}
      >
        Manual
      </button>
      <button
        type="button"
        aria-pressed={value === "auto"}
        onClick={() => onChange("auto")}
        className={`px-2 min-h-11 text-sm font-bold uppercase rounded-sm transition-colors ${
          value === "auto" ? "bg-white text-black" : "text-white/70"
        }`}
      >
        Auto
      </button>
    </div>
  );
}
