/**
 * Empaque ilustrado según el tipo de producto (sin fotos ni marcas).
 * La forma la da el tipo (botella, lata, bolsa…) y el color sale del nombre del producto,
 * así dos productos del mismo tipo se distinguen.
 */
import { memo } from "react";
import { packFor, type PackType } from "../lib/pack";

function hue(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 360;
}

function Shape({ type, c1, c2, c3 }: { type: PackType; c1: string; c2: string; c3: string }) {
  switch (type) {
    case "botella":
      return (
        <g>
          <rect x="44" y="6" width="12" height="9" rx="2" fill={c2} />
          <path d="M45 15h10v8c0 5 9 8 9 18v48c0 4-3 7-7 7H43c-4 0-7-3-7-7V41c0-10 9-13 9-18z" fill={c1} opacity=".9" />
          <rect x="36" y="48" width="28" height="22" fill={c3} />
          <rect x="36" y="48" width="28" height="4" fill={c2} />
        </g>
      );
    case "botella-aceite":
      return (
        <g>
          <rect x="44" y="8" width="12" height="8" rx="2" fill={c2} />
          <path d="M46 16h8v10l10 10v52c0 4-3 6-6 6H42c-3 0-6-2-6-6V36l10-10z" fill="#e8c547" opacity=".85" />
          <rect x="38" y="50" width="24" height="20" rx="2" fill={c3} />
        </g>
      );
    case "lata":
      return (
        <g>
          <rect x="32" y="16" width="36" height="76" rx="6" fill={c1} />
          <rect x="32" y="16" width="36" height="7" rx="3" fill="#cfd4d8" />
          <rect x="32" y="85" width="36" height="7" rx="3" fill="#b8bec3" />
          <rect x="32" y="40" width="36" height="26" fill={c3} />
          <circle cx="50" cy="53" r="8" fill={c2} />
        </g>
      );
    case "caja-bebida":
      return (
        <g>
          <path d="M30 22l10-10h20l10 10v70H30z" fill={c1} />
          <path d="M40 12h20l10 10H30z" fill={c2} />
          <rect x="30" y="44" width="40" height="28" fill={c3} />
          <circle cx="62" cy="56" r="6" fill={c2} />
          <rect x="56" y="4" width="3" height="12" fill="#fff" stroke={c2} strokeWidth="1" />
        </g>
      );
    case "bolsa-leche":
      return (
        <g>
          <path d="M28 18c0-4 4-6 8-6h28c4 0 8 2 8 6l2 70c0 4-3 6-7 6H33c-4 0-7-2-7-6z" fill="#f4f7fa" stroke={c2} strokeWidth="2" />
          <path d="M28 18c8 4 36 4 44 0" fill="none" stroke={c2} strokeWidth="2" />
          <rect x="32" y="40" width="36" height="26" rx="4" fill={c1} />
          <path d="M36 82c6-6 22-6 28 0" fill="none" stroke={c1} strokeWidth="3" />
        </g>
      );
    case "bolsa-snack":
      return (
        <g>
          <path d="M24 14l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4v6c4 22 4 50 0 72v4l-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4v-4c-4-22-4-50 0-72z" fill={c1} />
          <ellipse cx="50" cy="52" rx="18" ry="14" fill={c3} />
          <ellipse cx="50" cy="52" rx="10" ry="7" fill={c2} />
          <path d="M28 76h44" stroke={c3} strokeWidth="4" opacity=".7" />
        </g>
      );
    case "caja":
      return (
        <g>
          <path d="M26 16h40l8 6v72H34l-8-6z" fill={c2} opacity=".85" />
          <rect x="26" y="16" width="40" height="72" fill={c1} />
          <rect x="30" y="26" width="32" height="16" rx="3" fill={c3} />
          <circle cx="46" cy="64" r="12" fill={c3} opacity=".9" />
          <circle cx="42" cy="61" r="3" fill={c2} />
          <circle cx="50" cy="66" r="3" fill={c2} />
        </g>
      );
    case "barra":
      return (
        <g transform="rotate(-12 50 50)">
          <path d="M14 38h72v24H14z" fill={c1} />
          <path d="M10 38l4 4-4 4 4 4-4 4 4 4-4 4h4V38zM90 38l-4 4 4 4-4 4 4 4-4 4 4 4h-4V38z" fill={c1} />
          <rect x="30" y="42" width="40" height="16" rx="3" fill={c3} />
          <rect x="36" y="46" width="28" height="8" rx="2" fill={c2} />
        </g>
      );
    case "galletas":
      return (
        <g>
          <rect x="20" y="34" width="60" height="34" rx="12" fill={c1} />
          <rect x="34" y="34" width="32" height="34" fill={c3} />
          <circle cx="50" cy="51" r="10" fill={c2} />
          <circle cx="50" cy="51" r="6" fill={c3} opacity=".6" />
          <path d="M20 40c-4 2-4 20 0 22M80 40c4 2 4 20 0 22" stroke={c2} strokeWidth="2" fill="none" />
        </g>
      );
    case "frasco":
      return (
        <g>
          <rect x="34" y="12" width="32" height="12" rx="3" fill={c2} />
          <path d="M32 26h36c3 0 5 2 5 5v56c0 4-3 7-7 7H34c-4 0-7-3-7-7V31c0-3 2-5 5-5z" fill={c1} opacity=".9" />
          <rect x="30" y="46" width="40" height="28" rx="3" fill={c3} />
        </g>
      );
    case "vaso":
      return (
        <g>
          <path d="M26 30h48l-6 60H32z" fill={c1} />
          <rect x="24" y="22" width="52" height="10" rx="3" fill="#e9ecef" stroke={c2} strokeWidth="2" />
          <path d="M29 52h42l-2 20H31z" fill={c3} />
          <circle cx="50" cy="62" r="5" fill={c2} />
        </g>
      );
    case "pan":
      return (
        <g>
          <path d="M22 44c0-14 12-22 28-22s28 8 28 22v38c0 4-3 6-6 6H28c-3 0-6-2-6-6z" fill="#e7c48d" />
          <path d="M22 50h56v32c0 4-3 6-6 6H28c-3 0-6-2-6-6z" fill={c1} opacity=".85" />
          <rect x="34" y="58" width="32" height="16" rx="3" fill={c3} />
          <path d="M42 92l8-6 8 6" fill={c2} />
        </g>
      );
    case "huevos":
      return (
        <g>
          <path d="M14 46h72l-6 30H20z" fill={c1} />
          {[26, 42, 58, 74].map((x) => (
            <ellipse key={x} cx={x} cy="42" rx="7" ry="9" fill="#f6efe2" stroke="#d8c8ad" />
          ))}
          <rect x="30" y="56" width="40" height="10" rx="2" fill={c3} />
        </g>
      );
    case "bandeja":
      return (
        <g>
          <rect x="16" y="40" width="68" height="36" rx="8" fill={c3} />
          <rect x="20" y="36" width="60" height="34" rx="8" fill="#eef2f4" opacity=".7" />
          <path d="M28 54c6-10 38-10 44 0-6 10-38 10-44 0z" fill={c1} />
          <rect x="54" y="62" width="22" height="10" rx="2" fill={c2} />
        </g>
      );
    case "paquete-granos":
      return (
        <g>
          <path d="M30 18h40l4 74H26z" fill={c1} />
          <path d="M30 18h40l-4-6H34z" fill={c2} />
          <rect x="30" y="38" width="40" height="30" rx="4" fill={c3} />
          {[38, 46, 54, 62].map((x, i) => (
            <ellipse key={x} cx={x} cy={52 + (i % 2) * 6} rx="3" ry="2" fill={c2} />
          ))}
        </g>
      );
    case "fruta":
      return (
        <g>
          <circle cx="42" cy="58" r="20" fill={c1} />
          <circle cx="60" cy="54" r="18" fill={c2} />
          <path d="M58 36c2-8 8-10 12-10-1 6-5 10-12 10z" fill="#5a9e4b" />
        </g>
      );
    case "sobre":
      return (
        <g>
          <rect x="28" y="18" width="44" height="66" rx="3" fill={c1} />
          <path d="M28 18l22 16 22-16" fill="none" stroke={c3} strokeWidth="2" />
          <circle cx="50" cy="58" r="12" fill={c3} />
        </g>
      );
  }
}

interface Props {
  name: string;
  category?: string;
  type?: PackType;
  size?: number;
}

/** Colores reconocibles de marcas muy vendidas (solo el tono; el dibujo sigue siendo genérico) */
const BRAND_HUE: [RegExp, number][] = [
  [/coca[ -]?cola/i, 356],
  [/pepsi/i, 222],
  [/sprite|7 ?up/i, 135],
  [/colombiana|fanta|naranja/i, 28],
  [/manzana postob/i, 2],
  [/margarita/i, 46],
  [/doritos|de todito|todito/i, 8],
  [/alpina|oreo|nestl/i, 214],
  [/zen[uú]|ranchera|ramo/i, 2],
  [/festival|noel|jet\b/i, 18],
  [/quaker|avena/i, 32],
];
const brandHue = (name: string) => BRAND_HUE.find(([re]) => re.test(name))?.[1];

export const Pack = memo(function Pack({ name, category, type, size = 100 }: Props) {
  const kind = type ?? packFor(name, category);
  const h = brandHue(name) ?? hue(name);
  const c1 = `hsl(${h} 62% 46%)`;
  const c2 = `hsl(${(h + 40) % 360} 70% 32%)`;
  const c3 = `hsl(${(h + 180) % 360} 70% 92%)`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Empaque ilustrado: ${kind.replace("-", " ")}`}>
      <ellipse cx="50" cy="95" rx="30" ry="3" fill="#000" opacity=".08" />
      <Shape type={kind} c1={c1} c2={c2} c3={c3} />
    </svg>
  );
});
