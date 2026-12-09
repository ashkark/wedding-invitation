import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/components/ui/DesignSystem";

export interface ModernSelectOption {
  value: string;
  label: string;
  subtitle?: string;
  colorHex?: string;
  accentHex?: string;
}

interface ModernSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: ModernSelectOption[];
  placeholder?: string;
  allowClear?: boolean;
  className?: string;
  disabled?: boolean;
}

export const ColorSwatchCircle: React.FC<{
  primary?: string;
  accent?: string;
  size?: "sm" | "md";
}> = ({ primary, accent, size = "md" }) => {
  if (!primary) return null;
  const dim = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const bg =
    accent && accent !== primary
      ? `linear-gradient(135deg, ${primary} 0%, ${primary} 55%, ${accent} 55%, ${accent} 100%)`
      : primary;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block shrink-0 rounded-full border border-black/15 shadow-inner",
        dim
      )}
      style={{ background: bg }}
    />
  );
};

export const ModernSelect: React.FC<ModernSelectProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder = "Select option...",
  allowClear = true,
  className,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <div ref={rootRef} className={cn("relative space-y-1.5", className)}>
      {label && (
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal/70">
          {label}
        </label>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label || placeholder}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          "group flex w-full items-center justify-between gap-2 rounded-xl border bg-white/95 px-3.5 py-2.5 text-left text-sm shadow-sm transition-all duration-150",
          open
            ? "border-forest ring-2 ring-forest/15"
            : "border-gold/30 hover:border-forest/60",
          disabled && "cursor-not-allowed opacity-50 bg-ivory-warm"
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selectedOption?.colorHex && (
            <ColorSwatchCircle
              primary={selectedOption.colorHex}
              accent={selectedOption.accentHex}
              size="sm"
            />
          )}
          <span
            className={cn(
              "truncate",
              selectedOption ? "font-medium text-charcoal" : "text-charcoal/55"
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {allowClear && value !== "" && (
            <span
              role="button"
              tabIndex={-1}
              aria-label={`Clear ${label || "selection"}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                setOpen(false);
              }}
              className="rounded-full p-0.5 text-charcoal/45 hover:bg-forest/10 hover:text-forest"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-charcoal/50 transition-transform duration-200",
              open && "rotate-180 text-forest"
            )}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-gold/30 bg-white/95 p-1.5 shadow-2xl backdrop-blur-md"
        >
          {allowClear && (
            <button
              type="button"
              role="option"
              aria-selected={value === ""}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors",
                value === ""
                  ? "bg-forest/10 font-semibold text-forest"
                  : "text-charcoal/70 hover:bg-ivory-warm"
              )}
            >
              <span>{placeholder}</span>
              {value === "" && <Check className="h-3.5 w-3.5 text-forest" />}
            </button>
          )}
          {options.length === 0 ? (
            <div className="px-3 py-3 text-center text-xs text-charcoal/55">
              No matching options for current filters
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "mt-0.5 flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                    isSelected
                      ? "bg-forest text-ivory font-medium shadow-sm"
                      : "text-charcoal hover:bg-ivory-warm"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {opt.colorHex && (
                      <ColorSwatchCircle
                        primary={opt.colorHex}
                        accent={opt.accentHex}
                        size="md"
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                    {opt.subtitle && (
                      <span
                        className={cn(
                          "text-[11px]",
                          isSelected ? "text-ivory/75" : "text-charcoal/45"
                        )}
                      >
                        {opt.subtitle}
                      </span>
                    )}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-gold" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
