"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: React.ReactNode;
  onClear?: () => void;
  shape?: "card" | "pill";
  containerClassName?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      type = "text",
      leadingIcon,
      onClear,
      shape = "card",
      value,
      ...props
    },
    ref
  ) => {
    const hasClear = Boolean(onClear) && typeof value === "string" && value.length > 0;
    const radiusClass = shape === "pill" ? "rounded-full" : "rounded-[12px]";

    if (!leadingIcon && !onClear) {
      return (
        <input
          type={type}
          value={value}
          className={cn(
            "flex h-11 w-full bg-surface-subtle px-4 text-[14px] text-ink-primary placeholder:text-ink-tertiary",
            "border border-transparent transition-[background-color,border-color,box-shadow] duration-150 ease-out",
            "focus-visible:outline-none focus-visible:bg-surface focus-visible:border-hairline-strong focus-visible:ring-2 focus-visible:ring-brand/25",
            "disabled:cursor-not-allowed disabled:opacity-50",
            radiusClass,
            className
          )}
          ref={ref}
          {...props}
        />
      );
    }

    return (
      <div className={cn("relative flex items-center w-full", containerClassName)}>
        {leadingIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex items-center text-ink-tertiary"
          >
            {leadingIcon}
          </span>
        ) : null}
        <input
          type={type}
          value={value}
          className={cn(
            "flex h-11 w-full bg-surface-subtle text-[14px] text-ink-primary placeholder:text-ink-tertiary",
            "border border-transparent transition-[background-color,border-color,box-shadow] duration-150 ease-out",
            "focus-visible:outline-none focus-visible:bg-surface focus-visible:border-hairline-strong focus-visible:ring-2 focus-visible:ring-brand/25",
            "disabled:cursor-not-allowed disabled:opacity-50",
            leadingIcon ? "pl-10" : "pl-4",
            hasClear ? "pr-10" : "pr-4",
            radiusClass,
            className
          )}
          ref={ref}
          {...props}
        />
        {hasClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear input"
            className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-ink-tertiary hover:text-ink-primary hover:bg-surface-hover transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        ) : null}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
