import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#2A2A2A] text-[#F5F5F5]",
        high: "border-transparent bg-[#FF4444] text-white",
        medium: "border-transparent bg-[#F59E0B] text-[#111111]",
        low: "border border-yellow-400 bg-transparent text-yellow-300",
        success: "border-transparent bg-[#22C55E]/20 text-[#22C55E]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
