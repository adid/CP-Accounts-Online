"use client";

import * as React from "react";
import { cn } from "./utils";

export function Alert({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="alert"
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-900",
        className
      )}
      {...props}
    >
      <div className="flex items-start gap-2">{children}</div>
    </div>
  );
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-slate-700", className)} {...props} />;
}

export default Alert;
