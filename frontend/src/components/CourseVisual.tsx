import clsx from "clsx";
import type { ReactNode } from "react";
import type { AppKey } from "@/lib/types";

/** Editorial artwork per application. Original abstract compositions built from the palette: no external images, no logos. */
const INK = "#222620", IVORY = "#fffdf8";

export const APP_THEME: Record<AppKey, { bg: string; fg: string; label: string; name: string }> = {
  excel: { bg: "#e9eee3", fg: "#4a6040", label: "Spreadsheets", name: "Excel" },
  word: { bg: "#dde4ef", fg: "#3f5679", label: "Documents", name: "Word" },
  powerpoint: { bg: "#f5e5de", fg: "#8a4a35", label: "Presentations", name: "PowerPoint" },
  teams: { bg: "#f6ecd0", fg: "#7a5a12", label: "Collaboration", name: "Teams and OneDrive" },
  general: { bg: "#e8e5db", fg: "#484e47", label: "Digital skills", name: "Digital skills" },
};

const Art: Record<AppKey, () => ReactNode> = {
  excel: () => (
    <>
      <rect x="92" y="34" width="236" height="152" rx="8" fill={IVORY} stroke={INK} strokeWidth="1.5" />
      <rect x="92" y="34" width="236" height="24" rx="8" fill="#a7b39a" />
      <rect x="92" y="50" width="236" height="8" fill="#a7b39a" />
      {[0, 1, 2, 3].map((i) => <line key={i} x1={92 + 59 * (i + 1)} y1="34" x2={92 + 59 * (i + 1)} y2="186" stroke={INK} strokeOpacity=".18" />)}
      {[0, 1, 2, 3].map((i) => <line key={i} x1="92" y1={58 + 32 * i} x2="328" y2={58 + 32 * i} stroke={INK} strokeOpacity=".18" />)}
      {[0, 1, 2, 3].map((i) => <rect key={i} x={106 + 59 * i} y="44" width="26" height="5" rx="2.5" fill={INK} fillOpacity=".55" />)}
      <rect x="151" y="90" width="59" height="32" fill="#d6b66b" fillOpacity=".5" stroke={INK} strokeWidth="2" />
      {[[102, 130], [160, 100], [218, 150], [277, 118]].map(([x, y], i) => <rect key={i} x={x} y={y + (i % 2 ? -26 : 0)} width="40" height="5" rx="2.5" fill={INK} fillOpacity=".4" />)}
      <g transform="translate(244 118)"><rect width="22" height="46" rx="3" fill="#526b91" /><rect x="28" y="16" width="22" height="30" rx="3" fill="#c47b62" /><rect x="56" y="-6" width="22" height="52" rx="3" fill="#4a6040" /></g>
      <rect x="24" y="150" width="124" height="32" rx="16" fill={INK} /><text x="40" y="171" fill={IVORY} fontFamily="'JetBrains Mono Variable',monospace" fontSize="13">=SUM(B2:B9)</text>
    </>
  ),
  word: () => (
    <>
      <rect x="108" y="22" width="190" height="178" rx="6" fill={IVORY} stroke={INK} strokeWidth="1.5" transform="rotate(-3 203 111)" />
      <rect x="126" y="30" width="190" height="178" rx="6" fill={IVORY} stroke={INK} strokeWidth="1.5" />
      <rect x="146" y="52" width="92" height="12" rx="3" fill={INK} />
      <rect x="146" y="72" width="52" height="5" rx="2.5" fill="#c47b62" />
      {[96, 110, 124, 138].map((y, i) => <rect key={y} x="146" y={y} width={i === 3 ? 90 : 150} height="5" rx="2.5" fill={INK} fillOpacity=".35" />)}
      <rect x="146" y="156" width="150" height="30" rx="4" fill="#dde4ef" /><rect x="146" y="156" width="4" height="30" fill="#526b91" />
      <rect x="160" y="166" width="100" height="5" rx="2.5" fill={INK} fillOpacity=".45" /><rect x="160" y="176" width="64" height="5" rx="2.5" fill={INK} fillOpacity=".3" />
      <circle cx="86" cy="150" r="30" fill="#526b91" /><text x="86" y="164" textAnchor="middle" fill={IVORY} fontFamily="'Fraunces Variable',Georgia,serif" fontSize="44" fontStyle="italic">Aa</text>
    </>
  ),
  powerpoint: () => (
    <>
      <rect x="64" y="46" width="214" height="128" rx="8" fill="#c47b62" fillOpacity=".55" transform="rotate(-4 171 110)" />
      <rect x="100" y="34" width="228" height="140" rx="8" fill={IVORY} stroke={INK} strokeWidth="1.5" />
      <rect x="120" y="54" width="104" height="12" rx="3" fill={INK} /><rect x="120" y="74" width="70" height="5" rx="2.5" fill={INK} fillOpacity=".4" />
      <circle cx="268" cy="82" r="30" fill="#d6b66b" /><path d="M268 82 L268 52 A30 30 0 0 1 294 97 Z" fill="#c47b62" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={122 + i * 26} y={150 - [18, 34, 26, 46][i]} width="18" height={[18, 34, 26, 46][i]} rx="2" fill={i === 3 ? "#526b91" : INK} fillOpacity={i === 3 ? 1 : 0.7} />)}
      <rect x="100" y="186" width="228" height="4" rx="2" fill={INK} fillOpacity=".15" /><rect x="100" y="186" width="120" height="4" rx="2" fill={INK} />
      <path d="M52 168 l22 -12 v24 z" fill={INK} />
    </>
  ),
  teams: () => (
    <>
      <path d="M70 52 h140 a14 14 0 0 1 14 14 v44 a14 14 0 0 1 -14 14 h-86 l-26 22 v-22 h-28 a14 14 0 0 1 -14 -14 v-44 a14 14 0 0 1 14 -14 z" fill={IVORY} stroke={INK} strokeWidth="1.5" />
      {[72, 86].map((y, i) => <rect key={y} x="84" y={y} width={i ? 70 : 112} height="5" rx="2.5" fill={INK} fillOpacity=".4" />)}
      <circle cx="90" cy="108" r="6" fill="#4a6040" />
      <path d="M236 108 h86 a12 12 0 0 1 12 12 v34 a12 12 0 0 1 -12 12 h-10 v18 l-22 -18 h-54 a12 12 0 0 1 -12 -12 v-34 a12 12 0 0 1 12 -12 z" fill="#526b91" />
      <rect x="244" y="124" width="76" height="5" rx="2.5" fill={IVORY} fillOpacity=".85" /><rect x="244" y="138" width="48" height="5" rx="2.5" fill={IVORY} fillOpacity=".6" />
      <g transform="translate(150 150)"><path d="M18 40 a18 18 0 0 1 4 -35 a24 24 0 0 1 46 6 a15 15 0 0 1 -2 29 z" fill="#d6b66b" stroke={INK} strokeWidth="1.5" /><path d="M44 38 v-18 m-8 8 l8 -8 l8 8" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>
  ),
  general: () => (
    <>
      <circle cx="150" cy="110" r="62" fill="#a7b39a" fillOpacity=".7" /><circle cx="220" cy="100" r="50" fill="#526b91" fillOpacity=".75" /><circle cx="190" cy="140" r="38" fill="#c47b62" fillOpacity=".8" />
      <rect x="110" y="100" width="120" height="6" rx="3" fill={INK} /><rect x="110" y="116" width="76" height="6" rx="3" fill={INK} fillOpacity=".5" />
    </>
  ),
};

/** Course artwork panel. Decorative, so hidden from assistive technology. */
export function CourseVisual({ app = "general", className, showLabel = true }: { app?: AppKey; className?: string; showLabel?: boolean }) {
  const t = APP_THEME[app] ?? APP_THEME.general;
  const art = (Art[app] ?? Art.general)();
  return (
    <div aria-hidden className={clsx("relative overflow-hidden", className)} style={{ background: t.bg }}>
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full transition-transform duration-700 ease-out group-hover:scale-[1.04]">{art}</svg>
      {showLabel && <span className="absolute left-4 top-3 rounded-full bg-ivory/90 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-widest" style={{ color: t.fg }}>{t.label}</span>}
    </div>
  );
}
