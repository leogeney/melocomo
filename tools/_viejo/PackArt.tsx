/**
 * Ilustraciones genéricas de empaque (SVG propio, sin marcas ni logos).
 * Cada tipo de producto tiene su forma; el color sale del nombre para que
 * productos distintos se vean distintos dentro del mismo tipo.
 */
import type { PackType, Tone } from "../lib/packaging";

interface Props {
  type: PackType;
  tone?: Tone;
  /** Texto de la etiqueta (nombre corto del producto, en letra normal: no es un logo) */
  label?: string;
  /** Segunda línea pequeña (marca) */
  sub?: string;
  size?: number;
}

/** Colores por tono de categoría: [principal, claro]. Varias opciones para que no se vean iguales. */
const TONES: Record<Tone, [string, string][]> = {
  bebida: [["#d62839", "#ffd6da"], ["#1f6feb", "#d6e6ff"], ["#e8890c", "#ffe8c7"], ["#7b3fbf", "#ead9ff"], ["#00838f", "#ccf3f6"]],
  snack: [["#f2b705", "#fff3c4"], ["#e8590c", "#ffe3cf"], ["#d62839", "#ffd6da"], ["#2d9d5c", "#d3f2df"], ["#7b3fbf", "#ead9ff"]],
  dulce: [["#6d3b24", "#f3dfd2"], ["#c2185b", "#ffd3e5"], ["#7b3fbf", "#ead9ff"], ["#d62839", "#ffd6da"], ["#1f6feb", "#d6e6ff"]],
  lacteo: [["#1f6feb", "#e3eeff"], ["#4aa3df", "#e2f3fc"], ["#2d9d5c", "#d3f2df"], ["#c2185b", "#ffe0ec"], ["#e8890c", "#fff0db"]],
  panaderia: [["#b5651d", "#f7e6d4"], ["#d62839", "#ffe1e4"], ["#2d9d5c", "#dcf3e5"], ["#1f6feb", "#e3eeff"]],
  despensa: [["#2d9d5c", "#d3f2df"], ["#d62839", "#ffd6da"], ["#1f6feb", "#d6e6ff"], ["#e8890c", "#ffe8c7"], ["#5d4037", "#f0e0d6"], ["#00838f", "#ccf3f6"]],
  carnes: [["#c62828", "#ffdcdc"], ["#8d2b2b", "#f5d9d9"], ["#e8590c", "#ffe3cf"]],
  saludable: [["#2d9d5c", "#e0f5e8"], ["#00838f", "#d6f3f5"], ["#7cb342", "#eef7df"]],
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Corta el nombre en dos líneas cortas para la etiqueta. */
function lines(label: string): [string, string] {
  const words = label.replace(/\s+/g, " ").trim().split(" ");
  let a = "";
  let i = 0;
  while (i < words.length && (a + " " + words[i]).trim().length <= 12) a = (a + " " + words[i++]).trim();
  if (!a && words.length) a = words[i++].slice(0, 12);
  let b = "";
  while (i < words.length && (b + " " + words[i]).trim().length <= 12) b = (b + " " + words[i++]).trim();
  return [a, b];
}

export function PackArt({ type, tone = "despensa", label = "", sub = "", size = 120 }: Props) {
  const h = hash(label + "|" + sub + "|" + type);
  const pal = TONES[tone] ?? TONES.despensa;
  const [main, light] = pal[h % pal.length];
  const alt = pal[(h >>> 5) % pal.length][0];
  const accent = alt === main ? pal[(h + 1) % pal.length][0] : alt;
  const id = `g${h.toString(36)}`;
  const [l1, l2] = lines(label);
  const brand = sub.slice(0, 16);

  const shine = (
    <linearGradient id={`${id}s`} x1="0" x2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.25" stopColor="#fff" stopOpacity="0.35" />
      <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
  );
  const shadow = <ellipse cx="60" cy="112" rx="34" ry="4" fill="#000" opacity="0.12" />;
  const band = (y: number, w: number, x = 60 - w / 2, hgt = 22) => {
    const cx = x + w / 2;
    const fs = Math.min(8.5, (w - 4) / 6.2);
    const two = Boolean(l2) && hgt >= 18;
    return (
      <>
        <rect x={x} y={y} width={w} height={hgt} rx="3" fill={light} />
        {l1 && (
          <text textAnchor="middle" fontSize={fs} fontWeight="800" fill={main} fontFamily="Arial, Helvetica, sans-serif">
            <tspan x={cx} y={y + (two ? hgt / 2 - 1 : hgt / 2 + fs / 2.8)}>{l1}</tspan>
            {two && (
              <tspan x={cx} y={y + hgt / 2 + fs - 0.5}>
                {l2}
              </tspan>
            )}
          </text>
        )}
        {brand && hgt >= 22 && (
          <text x={cx} y={y + hgt + 8} textAnchor="middle" fontSize="6" fontWeight="600" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" opacity="0.95">
            {brand}
          </text>
        )}
      </>
    );
  };

  let body: JSX.Element;
  switch (type) {
    case "botella":
      body = (
        <>
          <rect x="51" y="8" width="18" height="9" rx="2" fill={accent} />
          <path d="M53 17h14v10c0 4 12 8 12 18v52c0 6-4 10-10 10H51c-6 0-10-4-10-10V45c0-10 12-14 12-18z" fill={main} />
          {band(56, 38)}
          <path d="M53 17h14v10c0 4 12 8 12 18v52c0 6-4 10-10 10H51c-6 0-10-4-10-10V45c0-10 12-14 12-18z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "agua":
      body = (
        <>
          <rect x="52" y="8" width="16" height="8" rx="2" fill={accent} />
          <path d="M54 16h12v9c0 4 12 7 12 16v56c0 6-4 10-10 10H52c-6 0-10-4-10-10V41c0-9 12-12 12-16z" fill="#cfe8f7" stroke="#9cc9e4" />
          <path d="M42 60h36v37c0 6-4 10-10 10H52c-6 0-10-4-10-10z" fill="#a7d4f0" opacity="0.7" />
          {band(48, 36)}
        </>
      );
      break;
    case "lata":
      body = (
        <>
          <rect x="38" y="14" width="44" height="94" rx="8" fill={main} />
          <rect x="40" y="10" width="40" height="8" rx="3" fill="#c9cfd4" />
          <rect x="40" y="104" width="40" height="6" rx="3" fill="#c9cfd4" />
          {band(50, 44, 38)}
          <rect x="38" y="14" width="44" height="94" rx="8" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "caja-liquido":
      body = (
        <>
          <path d="M36 28l10-14h28l10 14v78H36z" fill={main} />
          <path d="M46 14h28l10 14H36z" fill={light} opacity="0.6" />
          <rect x="66" y="6" width="6" height="12" rx="2" fill={accent} />
          {band(56, 48)}
          <path d="M36 28h48v78H36z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "bolsa-snack":
      body = (
        <>
          <path d="M34 16h52l-3 8 3 8v62l-3 8 3 8H34l3-8-3-8V32l3-8z" fill={main} />
          <path d="M34 16h52v6H34zM34 104h52v6H34z" fill={accent} opacity="0.7" />
          <circle cx="60" cy="58" r="17" fill={light} />
          <circle cx="60" cy="58" r="10" fill={accent} opacity="0.5" />
          {band(80, 42, 39, 14)}
          <path d="M34 16h52v94H34z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "caja":
      body = (
        <>
          <path d="M34 22l8-8h42l-8 8z" fill={light} />
          <path d="M76 22l8-8v86l-8 8z" fill={accent} />
          <rect x="34" y="22" width="42" height="86" fill={main} />
          <circle cx="55" cy="76" r="14" fill={light} opacity="0.9" />
          {band(34, 36, 37)}
        </>
      );
      break;
    case "galletas":
      body = (
        <>
          <rect x="18" y="40" width="84" height="46" rx="10" fill={main} />
          <rect x="18" y="40" width="10" height="46" rx="4" fill={accent} />
          <rect x="92" y="40" width="10" height="46" rx="4" fill={accent} />
          <circle cx="48" cy="63" r="13" fill="#c98b4f" />
          <circle cx="48" cy="63" r="9" fill="#e0aa6c" />
          {band(55, 34, 64, 16)}
          <rect x="18" y="40" width="84" height="46" rx="10" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "barra":
      body = (
        <>
          <path d="M14 50l6-6h80l6 6v20l-6 6H20l-6-6z" fill={main} />
          <path d="M14 50l6-6v32l-6-6zM106 50l-6-6v32l6-6z" fill={accent} />
          {band(51, 60, 30, 18)}
          <path d="M20 44h80v32H20z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "tarro":
      body = (
        <>
          <rect x="38" y="12" width="44" height="14" rx="3" fill={accent} />
          <rect x="34" y="26" width="52" height="80" rx="10" fill={main} />
          {band(52, 52, 34, 26)}
          <rect x="34" y="26" width="52" height="80" rx="10" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "frasco":
      body = (
        <>
          <rect x="44" y="10" width="32" height="12" rx="3" fill={accent} />
          <path d="M46 22h28v6c8 3 12 8 12 16v52c0 6-5 10-11 10H45c-6 0-11-4-11-10V44c0-8 4-13 12-16z" fill={main} />
          {band(52, 50, 35, 26)}
          <path d="M34 30h52v78H34z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "vaso":
      body = (
        <>
          <rect x="32" y="20" width="56" height="8" rx="3" fill="#e6e9ec" />
          <path d="M34 28h52l-7 78H41z" fill={main} />
          {band(52, 42)}
          <path d="M34 28h52l-7 78H41z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "bolsa-leche":
      body = (
        <>
          <path d="M38 14h44l4 10v74c0 6-5 10-11 10H45c-6 0-11-4-11-10V24z" fill="#f7f9fb" stroke="#d5dce2" />
          <path d="M34 70h52v28c0 6-5 10-11 10H45c-6 0-11-4-11-10z" fill={main} />
          <path d="M38 14h44v6H38z" fill={accent} />
          {band(40, 44)}
        </>
      );
      break;
    case "pan":
      body = (
        <>
          <path d="M30 34c0-14 12-22 30-22s30 8 30 22v66c0 5-4 8-9 8H39c-5 0-9-3-9-8z" fill="#f6efe2" stroke="#e2d4bd" />
          <path d="M30 70h60v30c0 5-4 8-9 8H39c-5 0-9-3-9-8z" fill={main} opacity="0.9" />
          <path d="M38 30c0-8 10-12 22-12s22 4 22 12v28H38z" fill="#d9a35f" />
          <path d="M38 40h44M38 48h44" stroke="#c48a45" />
          {band(76, 44)}
        </>
      );
      break;
    case "bolsa-grano":
      body = (
        <>
          <path d="M32 18h56v86c0 4-3 6-6 6H38c-3 0-6-2-6-6z" fill={main} />
          <path d="M32 18h56l-6-8H38z" fill={accent} />
          <rect x="40" y="58" width="40" height="38" rx="6" fill="#fff" opacity="0.85" />
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx={46 + (i % 5) * 7} cy={66 + Math.floor(i / 5) * 9} rx="2.6" ry="1.6" fill={accent} />
          ))}
          {band(30, 44, 38)}
        </>
      );
      break;
    case "sobre":
      body = (
        <>
          <path d="M38 12h44l2 16c6 4 8 10 8 18v54c0 5-4 8-9 8H37c-5 0-9-3-9-8V46c0-8 2-14 8-18z" fill={main} />
          <rect x="58" y="4" width="10" height="10" rx="2" fill={accent} />
          {band(52, 50)}
          <path d="M28 40h64v68H28z" fill={`url(#${id}s)`} />
        </>
      );
      break;
    case "embutido":
      body = (
        <>
          <rect x="16" y="34" width="88" height="58" rx="8" fill="#eef1f3" stroke="#cfd6db" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="24" y={44 + i * 11} width="72" height="8" rx="4" fill="#d27a6a" />
          ))}
          <rect x="16" y="34" width="88" height="16" rx="6" fill={main} />
          {band(36, 50, 35, 12)}
        </>
      );
      break;
    case "bandeja":
      body = (
        <>
          <path d="M16 56h88l-8 40H24z" fill="#e7ebee" />
          <path d="M26 56c6-16 22-24 34-24s28 8 34 24z" fill={main} opacity="0.85" />
          <path d="M16 56h88" stroke="#cdd4d9" strokeWidth="3" />
          {band(70, 50, 35, 14)}
        </>
      );
      break;
    case "huevos":
      body = (
        <>
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx={36 + i * 24} cy="52" rx="10" ry="13" fill="#f1dcc3" />
          ))}
          <path d="M18 60h84l-6 34H24z" fill={main} />
          {band(68, 56, 32, 16)}
        </>
      );
      break;
    case "fresco":
      body = (
        <>
          <circle cx="50" cy="66" r="26" fill={main} />
          <circle cx="74" cy="72" r="18" fill={accent} opacity="0.9" />
          <path d="M50 40c0-8 6-14 14-16-2 8-6 14-14 16z" fill="#3c9b4f" />
          <circle cx="42" cy="56" r="6" fill="#fff" opacity="0.35" />
        </>
      );
      break;
    default:
      body = (
        <>
          <rect x="30" y="20" width="60" height="88" rx="8" fill={main} />
          {band(52, 52)}
        </>
      );
  }

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`Ilustración genérica de empaque (${type})`} className="pack-art">
      <defs>{shine}</defs>
      {shadow}
      {body}
    </svg>
  );
}
