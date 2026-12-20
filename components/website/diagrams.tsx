import type { DiagramKind, DiagramPoint } from "@/lib/website/fields";
import { cn } from "@/lib/utils";

/**
 * The drawings services can be pinned on. Used by the website and by the editor
 * that places the points, so both always agree on where a point is.
 */
export const DIAGRAM_SIZE: Record<DiagramKind, { width: number; height: number }> = {
  body: { width: 240, height: 440 },
  face: { width: 320, height: 400 },
  teeth: { width: 360, height: 460 },
};

/** FDI tooth numbers, from the patient's right to left as a dentist looks at them. */
const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

interface Tooth {
  number: number;
  x: number;
  y: number;
  angle: number;
  width: number;
  height: number;
}

/** The server and the browser disagree on the last digits of sines. */
const round = (n: number) => Math.round(n * 100) / 100;

/** Teeth set along two facing half-ellipses; back teeth are wider. */
function arch(numbers: number[], upper: boolean): Tooth[] {
  const at = (a: number) => ({ x: 180 - Math.cos(a) * 138, y: Math.sin(a) * 178 });
  // Length along the curve at each step, so every tooth gets the room it needs.
  const steps = Array.from({ length: 401 }, (_, i) => (Math.PI * i) / 400);
  const lengths = [0];
  for (let i = 1; i < steps.length; i++) {
    const [p, q] = [at(steps[i - 1]), at(steps[i])];
    lengths.push(lengths[i - 1] + Math.hypot(q.x - p.x, q.y - p.y));
  }
  const sizes = numbers.map((n) => [0, 25, 21, 24, 24, 25, 33, 32, 30][n % 10]);
  const scale = lengths[400] / sizes.reduce((a, b) => a + b, 0);
  let passed = 0;
  return numbers.map((number, i) => {
    const middle = (passed + sizes[i] / 2) * scale;
    passed += sizes[i];
    const a = steps[lengths.findIndex((length) => length >= middle)];
    const { x, y } = at(a);
    // The slope of the curve here: a tooth's flat side follows the gum.
    const slope = (Math.atan2(Math.cos(a) * 178, Math.sin(a) * 138) * 180) / Math.PI;
    return {
      number,
      x: round(x),
      y: round(upper ? 208 - y : 252 + y),
      angle: round(upper ? -slope : slope),
      width: round(sizes[i] * scale - 2.5),
      height: number % 10 > 5 ? 34 : 30,
    };
  });
}
export const TEETH = [...arch(UPPER, true), ...arch(LOWER, false)];

const LINE = "fill-none stroke-current";

function Body() {
  return (
    <g className="text-[hsl(var(--border))]">
      <g className={LINE} strokeLinecap="round" strokeLinejoin="round">
        <path d="M78 104 C62 140 58 168 52 196 L42 246" strokeWidth="25" />
        <path d="M162 104 C178 140 182 168 188 196 L198 246" strokeWidth="25" />
        <path d="M101 226 C97 280 99 300 97 330 L95 410" strokeWidth="34" />
        <path d="M139 226 C143 280 141 300 143 330 L145 410" strokeWidth="34" />
        <path d="M94 420 L84 426 M146 420 L156 426" strokeWidth="18" />
      </g>
      <g className="fill-current">
        <ellipse cx="120" cy="38" rx="24" ry="29" />
        <path d="M109 60 h22 v20 h-22 z" />
        <path d="M82 90 C100 80 108 80 120 80 C132 80 140 80 158 90 C174 98 172 116 166 132 C160 150 157 164 157 180 C157 200 162 214 157 238 C150 254 90 254 83 238 C78 214 83 200 83 180 C83 164 80 150 74 132 C68 116 66 98 82 90 Z" />
      </g>
    </g>
  );
}

function Face() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M126 320 L122 396 M194 320 L198 396"
        className="stroke-[hsl(var(--border))]"
        strokeWidth="2"
      />
      <path
        d="M70 170 C62 70 112 34 160 34 C208 34 258 70 250 170 C247 236 228 300 196 332 C174 352 146 352 124 332 C92 300 73 236 70 170 Z"
        className="fill-[hsl(var(--secondary))] stroke-[hsl(var(--border))]"
        strokeWidth="2"
      />
      <path
        d="M62 190 C40 70 96 12 160 12 C224 12 280 70 258 190 C252 130 226 100 196 84 C150 118 92 106 62 190 Z"
        className="fill-[hsl(var(--border))]"
      />
      <g className={cn(LINE, "text-heading opacity-60")} strokeWidth="2.4">
        <path d="M98 158 C108 148 126 147 138 154" />
        <path d="M182 154 C194 147 212 148 222 158" />
        <path d="M100 182 C110 171 128 171 138 183 C127 191 111 191 100 182 Z" />
        <path d="M182 183 C192 171 210 171 220 182 C209 191 193 191 182 183 Z" />
        <path d="M156 186 C154 210 144 226 146 234 C150 241 170 241 174 234" />
        <path d="M130 276 C142 267 153 268 160 272 C167 268 178 267 190 276 C178 292 142 292 130 276 Z" />
        <path d="M130 276 C146 279 174 279 190 276" />
      </g>
      <circle cx="119" cy="182" r="5" className="fill-[rgb(var(--heading))] opacity-60" />
      <circle cx="201" cy="182" r="5" className="fill-[rgb(var(--heading))] opacity-60" />
    </g>
  );
}

/** The drawing itself. Teeth report clicks; the other two only show. */
export function Diagram({
  kind,
  points,
  active,
  onTooth,
  className,
}: {
  kind: DiagramKind;
  points: DiagramPoint[];
  active: number | null;
  onTooth?: (tooth: number) => void;
  className?: string;
}) {
  const { width, height } = DIAGRAM_SIZE[kind];
  const owner = (tooth: number) => points.findIndex((p) => p.teeth.includes(tooth));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden className={cn("h-auto w-full", className)}>
      {kind === "body" && <Body />}
      {kind === "face" && <Face />}
      {kind === "teeth" &&
        TEETH.map((tooth) => {
          const index = owner(tooth.number);
          const on = index >= 0 && index === active;
          return (
            <g
              key={tooth.number}
              transform={`translate(${tooth.x} ${tooth.y}) rotate(${tooth.angle})`}
              onClick={onTooth ? () => onTooth(tooth.number) : undefined}
              className={cn((onTooth || index >= 0) && "cursor-pointer")}
            >
              <rect
                x={-tooth.width / 2}
                y={-tooth.height / 2}
                width={tooth.width}
                height={tooth.height}
                rx={tooth.number % 10 > 5 ? 8 : 10}
                strokeWidth="1.5"
                className={cn(
                  "transition-[fill] duration-200",
                  on
                    ? "fill-[rgb(var(--brand-primary))] stroke-[rgb(var(--brand-primary))]"
                    : index >= 0
                      ? "fill-[hsl(var(--secondary))] stroke-[rgb(var(--brand-primary))]"
                      : "fill-[rgb(var(--surface))] stroke-[hsl(var(--border))]"
                )}
              />
              <text
                transform={`rotate(${-tooth.angle})`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                className={cn(on ? "fill-[hsl(var(--primary-foreground))]" : "fill-current")}
              >
                {tooth.number}
              </text>
            </g>
          );
        })}
    </svg>
  );
}
