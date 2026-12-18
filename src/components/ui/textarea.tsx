import * as React from "react";

import { controlClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(controlClass, "py-2.5", className)} {...props} />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
