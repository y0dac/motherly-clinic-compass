import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Small two-tone pictures for the dashboard tabs, drawn like the larger scenes:
 * a navy body and one petal. The petal fills in when its tab is open.
 */
function Icon({ className, children }: { className?: string | undefined; children: ReactNode }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden focusable="false">
      {children}
    </svg>
  );
}

const ink = "fill-petal-ink";
const pale = "fill-petal-pale";
const petal = "tab-petal";
const line = "fill-none stroke-petal-pale";

type IconProps = { className?: string | undefined };
export type TabIcon = (props: IconProps) => ReactNode;

export const HomeIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path d="M3 15L16 4L29 15L26.500 17V28H5.500V17Z" className={ink} />
    <path d="M16 27C10 23 10 17 16 12C22 17 22 23 16 27Z" className={petal} />
  </Icon>
);

export const BookIcon: TabIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="6" width="26" height="23" rx="5" className={ink} />
    <path d="M6 12H26V24Q26 26 24 26H8Q6 26 6 24Z" className={pale} />
    <path d="M9 3V8M23 3V8" className="stroke-petal-ink" strokeWidth="3" strokeLinecap="round" />
    <path d="M16 25C11.500 22 11.500 17 16 13C20.500 17 20.500 22 16 25Z" className={petal} />
  </Icon>
);

export const ClockIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path d="M20 20C20 10 24 4 31 2C32 11 28 18 20 20Z" className={petal} />
    <circle cx="14.500" cy="17.500" r="11.500" className={ink} />
    <path
      d="M14.500 11V17.500L19 20.500"
      className={line}
      strokeWidth="2.600"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Icon>
);

export const FileIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path d="M3 8Q3 5 6 5H12L15 8H26Q29 8 29 11V24H3Z" className={ink} />
    <rect x="7" y="11" width="18" height="12" rx="2" className={pale} />
    <path d="M2 17H30L27.500 26Q27 28 25 28H7Q5 28 4.500 26Z" className={petal} />
  </Icon>
);

export const BillIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path
      d="M6 3H26V29L22.700 26.500L19.300 29L16 26.500L12.700 29L9.300 26.500L6 29Z"
      className={ink}
    />
    <path
      d="M10.500 9H21.500M10.500 13.500H17"
      className={line}
      strokeWidth="2.400"
      strokeLinecap="round"
    />
    <path
      d="M19 23.500C15.500 21 15.500 17.500 19 14.500C22.500 17.500 22.500 21 19 23.500Z"
      className={petal}
    />
  </Icon>
);

export const SunIcon: TabIcon = (props) => (
  <Icon {...props}>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
      <path
        key={angle}
        d="M16 9C13.500 6.500 13.500 3.500 16 1C18.500 3.500 18.500 6.500 16 9Z"
        transform={`rotate(${angle} 16 16)`}
        className={petal}
      />
    ))}
    <circle cx="16" cy="16" r="6.500" className={ink} />
  </Icon>
);

export const FindIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path
      d="M20 20L27.500 27.500"
      className="stroke-petal-ink"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="13.500" cy="13.500" r="11" className={ink} />
    <circle cx="13.500" cy="13.500" r="7.800" className={pale} />
    <path
      d="M13.500 20C9.500 17 9.500 12 13.500 8C17.500 12 17.500 17 13.500 20Z"
      className={petal}
    />
  </Icon>
);

export const WeekIcon: TabIcon = (props) => (
  <Icon {...props}>
    <rect x="2" y="5" width="28" height="23" rx="5" className={ink} />
    {[9, 16, 23].map((x) => (
      <path
        key={x}
        d={`M${x} 24C${x - 3.5} 20 ${x - 3.5} 14 ${x} 10C${x + 3.5} 14 ${x + 3.5} 20 ${x} 24Z`}
        className={x === 16 ? petal : pale}
      />
    ))}
  </Icon>
);

export const TaskIcon: TabIcon = (props) => (
  <Icon {...props}>
    <rect x="5" y="5" width="22" height="25" rx="5" className={ink} />
    <path
      d="M10 18L14.500 22.500L22 14"
      className={line}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M9 7C11 2 21 2 23 7C21 10 11 10 9 7Z" className={petal} />
  </Icon>
);

export const BedIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path d="M2 6Q2 5 3.500 5Q5 5 5 6V20H27V17H30V28H27V25H5V28H2Z" className={ink} />
    <rect x="6.500" y="13" width="7" height="6" rx="2.500" className={pale} />
    <path d="M14 19C16 11 24 10 29 16V19Z" className={petal} />
  </Icon>
);

export const TeamIcon: TabIcon = (props) => (
  <Icon {...props}>
    <circle cx="22" cy="10" r="4.500" className={petal} />
    <path d="M14 27C14 20 17 16 22 16C27 16 30 20 30 27Z" className={petal} />
    <circle cx="11.500" cy="9" r="5.500" className={ink} />
    <path d="M2 28C2 20 5.500 16 11.500 16C17.500 16 21 20 21 28Z" className={ink} />
  </Icon>
);

export const PriceIcon: TabIcon = (props) => (
  <Icon {...props}>
    <path d="M18 12C18 5 23 2 30 2C30 9 26 13 18 12Z" className={petal} />
    <path d="M4 15L15 4H24Q27 4 27 7V16L16 27Q14 29 12 27L4 19Q2 17 4 15Z" className={ink} />
    <circle cx="21" cy="10" r="2.500" className={pale} />
  </Icon>
);
