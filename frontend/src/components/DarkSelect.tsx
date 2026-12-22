import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";

export interface DarkSelectOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface DarkSelectProps {
  options: DarkSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  className?: string;
  disabled?: boolean;
}

export const DarkSelect: React.FC<DarkSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  emptyMessage = "No options available.",
  emptyActionLabel,
  onEmptyAction,
  className = "",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? null;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.value === value);
    setHighlightedIdx(idx >= 0 ? idx : options.length > 0 ? 0 : -1);
  }, [open, options, value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (options.length > 0) {
        setHighlightedIdx((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (options.length > 0) {
        setHighlightedIdx((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0 && highlightedIdx < options.length) {
        onChange(options[highlightedIdx].value);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#161224]/90 px-4 py-2.5 text-left text-sm text-slate-100 transition hover:border-pink-400/50 focus:outline-none focus:ring-2 focus:ring-pink-500/60 disabled:opacity-50"
      >
        <div className="min-w-0 flex-1 truncate">
          {selectedOption ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-medium text-white truncate">{selectedOption.label}</span>
              {selectedOption.subtitle && (
                <span className="truncate text-xs text-slate-400">{selectedOption.subtitle}</span>
              )}
            </div>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180 text-pink-400" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-white/15 bg-[#161224]/95 p-1.5 text-slate-100 shadow-2xl backdrop-blur-xl"
        >
          {options.length === 0 ? (
            <div className="px-3 py-3 text-center text-xs text-slate-400 space-y-2">
              <p>{emptyMessage}</p>
              {emptyActionLabel && onEmptyAction && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onEmptyAction();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{emptyActionLabel}</span>
                </button>
              )}
            </div>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  type="button"
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                    isSelected || isHighlighted
                      ? "bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-white"
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{opt.label}</div>
                    {opt.subtitle && (
                      <div className="truncate text-xs text-slate-400">{opt.subtitle}</div>
                    )}
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-pink-400" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
