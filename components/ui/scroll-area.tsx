"use client";

import * as React from "react";
import { cn } from "./utils";

export function ScrollArea({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("relative overflow-y-auto", className)} {...props}>
      {children}
    </div>
  );
}

export default ScrollArea;
