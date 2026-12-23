import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold",
    "transition-[background-color,color,transform,opacity,box-shadow] duration-150 ease-out",
    "active:scale-[0.97] select-none cursor-pointer",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
    "disabled:pointer-events-none disabled:opacity-45",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-brand text-brand-foreground hover:bg-brand-hover",
        primary:
          "bg-brand text-brand-foreground hover:bg-brand-hover",
        secondary:
          "bg-surface-subtle text-ink-primary hover:bg-surface-hover",
        outline:
          "border border-hairline-strong bg-surface text-ink-primary hover:bg-surface-subtle",
        ghost:
          "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle",
        destructive:
          "bg-danger text-white hover:opacity-90",
        "destructive-soft":
          "bg-danger-soft text-danger hover:opacity-90",
        link:
          "bg-transparent text-brand-text underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-11 px-5 text-[14px] rounded-full",
        card: "h-11 px-4 text-[14px] rounded-[12px]",
        sm: "h-9 px-3.5 text-[14px] rounded-full",
        lg: "h-12 px-6 text-[16px] rounded-full",
        icon: "h-11 w-11 rounded-full shrink-0",
        "icon-sm": "h-9 w-9 rounded-full shrink-0",
        fab: "h-[52px] w-[52px] rounded-full shadow-float shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
