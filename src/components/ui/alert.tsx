import * as React from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";

import { cn } from "@/lib/utils";

const tones = {
  info: { icon: Info, box: "bg-muted", iconColor: "text-muted-foreground", role: "note" },
  success: {
    icon: CircleCheck,
    box: "border border-success bg-card",
    iconColor: "text-success",
    role: "status",
  },
  error: {
    icon: CircleAlert,
    box: "border border-destructive bg-card",
    iconColor: "text-destructive",
    role: "alert",
  },
} as const;

interface NoticeProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: keyof typeof tones;
  /** Trailing control, such as a retry or dismiss button. */
  action?: React.ReactNode;
}

/** Inline message. The tone sets the icon and the live-region role. */
const Notice = React.forwardRef<HTMLDivElement, NoticeProps>(
  ({ tone = "info", action, className, children, ...props }, ref) => {
    const { icon: Icon, box, iconColor, role } = tones[tone];
    return (
      <div
        ref={ref}
        role={role}
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-md px-4 py-3 text-sm text-foreground",
          box,
          className,
        )}
        {...props}
      >
        <Icon className={cn("size-5 shrink-0", iconColor)} aria-hidden />
        <div className="min-w-0 flex-1 basis-48">{children}</div>
        {action}
      </div>
    );
  },
);
Notice.displayName = "Notice";

export { Notice };
