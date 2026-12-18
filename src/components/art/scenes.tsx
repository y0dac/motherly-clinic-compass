import type { CSSProperties, ReactNode } from "react";
import { Blossom } from "@/components/art/ZahraaFlower";
import { cn } from "@/lib/utils";

/**
 * Flat scenes in the logo's petal shapes and colors. Each `data-part` group
 * rises into place when the landing page animates; without motion they are
 * simply there.
 */
function Scene({ className, children }: { className?: string | undefined; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 240 200"
      className={cn("h-auto w-full", className)}
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

type ArtProps = { className?: string };

/** Stethoscope whose tubes curl into a leaf. */
export function ConsultArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path d="M34 176C22 112 62 66 134 58C142 122 102 172 34 176Z" className="fill-petal-pale" />
      </g>
      <g data-part className="fill-none stroke-petal-ink" strokeWidth="8" strokeLinecap="round">
        <path d="M74 28C62 82 78 108 102 108C126 108 142 82 130 28" />
        <path d="M102 108C102 156 128 174 154 168C180 162 184 138 182 118" />
        <path d="M74 28H84M130 28H120" />
      </g>
      <g data-part>
        <circle cx="182" cy="98" r="24" className="fill-petal" />
        <circle cx="182" cy="98" r="10" className="fill-petal-pale" />
      </g>
    </Scene>
  );
}

/** Ultrasound screen with a small curled baby. */
export function ScanArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <rect x="24" y="18" width="192" height="150" rx="20" className="fill-petal-ink" />
        <path d="M84 168H156L166 188H74Z" className="fill-petal-ink" />
      </g>
      <g data-part>
        <path d="M104 34H136L190 138C152 160 88 160 50 138Z" className="fill-petal-pale" />
        <path d="M112 62H128L166 130C140 144 100 144 74 130Z" className="fill-petal-soft" />
      </g>
      <g data-part>
        <path
          d="M112 106C128 88 158 98 154 120C150 140 118 142 106 126C110 124 114 122 116 118Z"
          className="fill-petal"
        />
        <circle cx="102" cy="100" r="18" className="fill-primary" />
        <path
          d="M128 112C118 116 116 126 124 130"
          className="fill-none stroke-petal-pale"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </Scene>
  );
}

/** A swaddled newborn held by two petals. */
export function BirthArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path d="M120 190C40 186 16 122 30 54C92 72 128 122 120 190Z" className="fill-petal-soft" />
      </g>
      <g data-part>
        <path
          d="M120 190C200 186 224 122 210 54C148 72 112 122 120 190Z"
          className="fill-petal-pale"
        />
      </g>
      <g data-part>
        <path d="M120 182C78 158 72 104 120 62C168 104 162 158 120 182Z" className="fill-petal" />
        <path
          d="M120 182C134 150 146 128 154 108C164 142 152 164 120 182Z"
          className="fill-primary"
          opacity="0.6"
        />
        <circle cx="120" cy="70" r="27" className="fill-petal-ink" />
        <circle cx="120" cy="75" r="21" className="fill-petal-pale" />
        <path
          d="M109 76q4 4 8 0M123 76q4 4 8 0"
          className="fill-none stroke-petal-ink"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </Scene>
  );
}

/** A cot under a crescent moon. */
export function StayArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path
          d="M190 20C158 26 146 62 168 84C182 98 204 96 214 84C186 84 172 50 190 20Z"
          className="fill-petal-soft"
        />
      </g>
      <g data-part>
        <path
          d="M44 160L34 186M172 160L182 186"
          className="stroke-petal-ink"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path d="M24 96H192C192 142 162 166 108 166C54 166 24 142 24 96Z" className="fill-petal" />
        <path
          d="M24 96H192C192 106 190.500 115 188 122H28C25.500 115 24 106 24 96Z"
          className="fill-primary"
          opacity="0.55"
        />
      </g>
      <g data-part>
        <path d="M24 96C14 58 42 30 84 34C92 58 82 82 72 96Z" className="fill-petal-ink" />
        <circle cx="112" cy="86" r="16" className="fill-petal-pale" />
        <path d="M122 96C130 70 166 68 184 96Z" className="fill-petal-soft" />
      </g>
    </Scene>
  );
}

/** Patient file. */
export function FileArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <path
        d="M40 46C40 38 46 32 54 32H98L114 50H186C194 50 200 56 200 64V80H40Z"
        className="fill-petal-ink"
      />
      <rect x="58" y="60" width="124" height="90" rx="8" className="fill-petal-pale" />
      <path
        d="M76 82H130M76 98H112"
        className="stroke-petal-ink"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M30 112H210L196 168C194 176 188 180 180 180H60C52 180 46 176 44 168Z"
        className="fill-petal"
      />
    </Scene>
  );
}

/** Calendar with one day in bloom. */
export function CalendarArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <rect x="40" y="34" width="160" height="148" rx="16" className="fill-petal-pale" />
      <path
        d="M40 50C40 41 47 34 56 34H184C193 34 200 41 200 50V74H40Z"
        className="fill-petal-ink"
      />
      <path
        d="M82 22V44M158 22V44"
        className="stroke-petal-soft"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle
          key={i}
          cx={70 + (i % 4) * 33}
          cy={104 + Math.floor(i / 4) * 42}
          r="8"
          className="fill-petal-soft"
        />
      ))}
      <path
        d="M136 124C116 138 116 164 136 178C156 164 156 138 136 124Z"
        className="fill-primary"
      />
    </Scene>
  );
}

/** The confirmed visit: an open flower. */
export function ConfirmArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g transform="translate(120 160) scale(0.5)">
        <Blossom />
      </g>
    </Scene>
  );
}

/**
 * The journey flower. `stage` 0 to 3 sets the still picture; the landing page
 * scroll drives the same variables continuously on wide screens.
 */
export const journeyStages = [
  { "--bloom": 0, "--leaf": 0, "--bud": 0, "--bud-bloom": 0 },
  { "--bloom": 0.45, "--leaf": 1, "--bud": 0, "--bud-bloom": 0 },
  { "--bloom": 0.85, "--leaf": 1, "--bud": 1, "--bud-bloom": 0 },
  { "--bloom": 1, "--leaf": 1, "--bud": 1, "--bud-bloom": 0.75 },
] as const;

export function JourneyFlower({
  stage,
  className,
  id,
}: {
  stage: 0 | 1 | 2 | 3;
  className?: string;
  id?: string;
}) {
  return (
    <svg
      id={id}
      viewBox="0 0 520 640"
      className={cn("h-auto w-full", className)}
      style={journeyStages[stage] as CSSProperties}
      aria-hidden
      focusable="false"
    >
      <g className="fill-none stroke-petal-ink" strokeLinecap="round">
        <path d="M250 318C262 420 258 520 236 632" strokeWidth="9" />
      </g>
      <g transform="translate(252 520)">
        <path
          d="M0 0C-34 -62 -96 -76 -152 -58C-118 -4 -56 22 0 0Z"
          className="fill-petal-ink"
          style={{ transform: "scale(var(--leaf))" }}
        />
      </g>
      {/* The second flower: a new life on the same stem. */}
      <g transform="translate(255 470)">
        <g style={{ transform: "scale(var(--bud))" }}>
          <path
            d="M0 0C30 -14 84 -20 112 -62"
            className="fill-none stroke-petal-ink"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <g transform="translate(112 -60) rotate(24) scale(0.36)">
            <g style={{ "--bloom": "var(--bud-bloom)" } as CSSProperties}>
              <Blossom />
            </g>
          </g>
        </g>
      </g>
      <g transform="translate(250 322)">
        <Blossom />
      </g>
    </svg>
  );
}

/** Women's health: a calm figure with a leaf behind her. */
export function WomenArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path
          d="M150 182C142 112 172 58 222 40C234 104 210 158 150 182Z"
          className="fill-petal-pale"
        />
        <path d="M84 182C92 116 62 70 18 56C8 112 28 160 84 182Z" className="fill-petal-soft" />
      </g>
      <g data-part>
        <path
          d="M118 18C72 18 62 62 68 96C72 122 62 138 60 154H176C178 130 168 118 168 88C168 48 152 18 118 18Z"
          className="fill-petal-ink"
        />
        <path d="M104 96H134V142H104Z" className="fill-petal-soft" />
        <path
          d="M119 36C142 36 148 56 146 78C144 98 132 110 119 110C106 110 94 98 92 78C90 56 96 36 119 36Z"
          className="fill-petal-pale"
        />
        <path d="M90 78C88 50 104 40 132 40C126 58 110 66 90 78Z" className="fill-petal-ink" />
        <path
          d="M103 80q5 4 10 0M125 80q5 4 10 0M112 96q7 5 14 0"
          className="fill-none stroke-petal-ink"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      <g data-part>
        <path
          d="M44 190C48 150 78 134 104 132C110 146 128 146 134 132C162 134 190 150 194 190Z"
          className="fill-petal"
        />
      </g>
    </Scene>
  );
}

/** Checkups: a clipboard with a heart and one steady line. */
export function CheckupArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path d="M22 168C20 112 46 70 96 56C104 116 78 156 22 168Z" className="fill-petal-soft" />
      </g>
      <g data-part>
        <rect x="64" y="26" width="128" height="162" rx="14" className="fill-petal-ink" />
        <rect x="76" y="42" width="104" height="134" rx="6" className="fill-petal-pale" />
        <rect x="100" y="16" width="56" height="26" rx="10" className="fill-petal-soft" />
      </g>
      <g data-part>
        <path
          d="M128 118C104 102 98 88 104 76C110 66 124 68 128 80C132 68 146 66 152 76C158 88 152 102 128 118Z"
          className="fill-primary"
        />
        <path
          d="M90 144H112L120 132L132 158L140 144H166"
          className="fill-none stroke-petal-ink"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </Scene>
  );
}

/** Awareness: a ribbon resting on petals. */
export function AwarenessArt({ className }: ArtProps) {
  return (
    <Scene className={className}>
      <g data-part>
        <path d="M120 190C50 180 18 128 26 62C88 78 124 126 120 190Z" className="fill-petal-pale" />
        <path
          d="M120 190C190 180 222 128 214 62C152 78 116 126 120 190Z"
          className="fill-petal-pale"
        />
      </g>
      <g data-part>
        <path d="M98 34L176 172L150 188L84 66Z" className="fill-petal" />
        <path
          d="M142 34C156 52 154 72 140 96L90 188L64 172L120 72C126 60 126 50 120 44C114 50 114 60 120 72L104 100L98 88C84 66 86 48 98 34C110 18 130 18 142 34Z"
          className="fill-primary"
        />
      </g>
    </Scene>
  );
}
