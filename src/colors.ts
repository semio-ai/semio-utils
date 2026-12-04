import Color from "color";
import { formatHex, hsl as toHsl, parse, toGamut, type Rgb } from "culori";

// Three comma-separated components of at most three digits each, not part of a
// longer run of digits. Bounding the digits keeps a long digit string linear;
// with `\d+` an unanchored match retried from every position is quadratic.
const regex = /(?<!\d)(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})(?!\d)/;

/**
 * Converts a hexadecimal color value to an RGBA color string.
 *
 * @param hex - The hex color string (with or without #)
 * @param alpha - The opacity value between 0 and 1
 * @returns An RGBA color string
 * @throws {Error} If the hex color format is invalid
 *
 * @example
 * ```typescript
 * const color = hexToRgba('#ff0000', 0.5); // "rgba(255, 0, 0, 0.5)"
 * ```
 */
export const hexToRgba = (hex: string, alpha: number): string => {
  // Remove the hash at the start if it's there
  const h = hex.replace(/^#/, "");

  // Parse r, g, b values
  let r: number, g: number, b: number;

  if (h.length === 3) {
    r = parseInt(h[0] + h[0], 16);
    g = parseInt(h[1] + h[1], 16);
    b = parseInt(h[2] + h[2], 16);
  } else if (h.length === 6) {
    r = parseInt(h.substring(0, 2), 16);
    g = parseInt(h.substring(2, 4), 16);
    b = parseInt(h.substring(4, 6), 16);
  } else {
    throw new Error("Invalid HEX color.");
  }

  return `rgba(${r.toFixed(0)}, ${g.toFixed(0)}, ${b.toFixed(0)}, ${alpha.toString()})`;
};

/**
 * Converts an RGB color value to an RGBA color string.
 *
 * @param rgb - The RGB color string in format "r, g, b"
 * @param alpha - The opacity value between 0 and 1
 * @returns An RGBA color string
 * @throws {Error} If the RGB color format is invalid
 */
export const rgbToRgba = (rgb: string, alpha: number): string => {
  // Extract r, g, b values
  const result = regex.exec(rgb);
  if (!result) {
    throw new Error("Invalid RGB color.");
  }

  const r = parseInt(result[1]);
  const g = parseInt(result[2]);
  const b = parseInt(result[3]);

  return `rgba(${r.toFixed()}, ${g.toFixed()}, ${b.toFixed()}, ${alpha.toFixed(2)})`;
};

/**
 * Converts an HSL color value to an RGBA color string.
 *
 * @param hsl - The HSL color string in format "h, s, l"
 * @param alpha - The opacity value between 0 and 1
 * @returns An RGBA color string
 * @throws {Error} If the HSL color format is invalid
 */
export const hslToRgba = (hsl: string, alpha: number): string => {
  // Extract h, s, l values
  const result = regex.exec(hsl);
  if (!result) {
    throw new Error("Invalid HSL color.");
  }

  const h = parseInt(result[1]) / 360;
  const s = parseInt(result[2]) / 100;
  const l = parseInt(result[3]) / 100;

  let r: number, g: number, b: number;

  if (s === 0) {
    r = l; // achromatic
    g = l;
    b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      let t1 = t;
      if (t1 < 0) t1 += 1;
      if (t1 > 1) t1 -= 1;
      if (t1 < 1 / 6) return p + (q - p) * 6 * t1;
      if (t1 < 1 / 2) return q;
      if (t1 < 2 / 3) return p + (q - p) * (2 / 3 - t1) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return `rgba(${Math.round(r * 255).toFixed(0)}, ${Math.round(g * 255).toFixed(0)}, ${Math.round(b * 255).toFixed(0)}, ${alpha.toString()})`;
};

// CSS Color 4 gamut mapping: chroma reduction in OKLCH, which keeps hue and lightness.
const toSrgb = toGamut("rgb", "oklch");

// `hsl(h, s, l)` with saturation or lightness missing its `%`, which CSS rejects
// but `alpha()` has always accepted, so callers passing it keep working. Each
// takes an optional `%`, so a partly unitless colour such as `hsl(204, 70, 53%)`
// is read too.
const UNITLESS_HSL = /^(hsla?\(\s*[\d.]+(?:deg)?\s*,\s*)([\d.]+)%?(\s*,\s*)([\d.]+)%?(\s*[,)])/i;

/**
 * Parses any CSS colour (hex, named, `rgb()`/`hsl()` in comma or space syntax, `oklch()`,
 * `lab()`, …) into sRGB, mapping an out-of-gamut colour into it by chroma reduction.
 * Also reads `hsl(h, s, l)` with unitless saturation or lightness as percentages.
 *
 * @throws {Error} If the string is not a CSS colour, such as `var(--x)` or `currentColor`
 */
function parseToSrgb(color: string): Rgb {
  const parsed = parse(color) ?? parse(color.trim().replace(UNITLESS_HSL, "$1$2%$3$4%$5"));
  if (!parsed) throw new Error(`Unsupported color format: ${color}`);
  return toSrgb(parsed);
}

/**
 * Gives a CSS colour the opacity `opacity`, replacing any alpha it carried.
 *
 * Accepts any CSS colour string (see {@link parseToSrgb}); the result is always an sRGB
 * `rgba()` string, because consumers outside CSS (three.js materials) cannot read the
 * wider-gamut syntaxes.
 *
 * @param color - Any CSS colour string
 * @param opacity - The desired opacity value between 0 and 1
 * @returns An RGBA color string
 * @throws {Error} If `color` is not a CSS colour
 *
 * @example
 * ```typescript
 * const transparentRed = alpha('#ff0000', 0.5); // "rgba(255, 0, 0, 0.5)"
 * const translucentRed = alpha('oklch(62.8% 0.258 29.23)', 0.7); // "rgba(255, 0, 0, 0.7)"
 * ```
 */
export const alpha = (color: string, opacity: number): string => {
  const { r, g, b } = parseToSrgb(color);
  // The gamut mapping leaves every channel in [0, 1].
  const channel = (value: number) => Math.round(value * 255).toFixed(0);
  return `rgba(${channel(r)}, ${channel(g)}, ${channel(b)}, ${opacity.toString()})`;
};

/**
 * Lightens or darkens a CSS colour by scaling its HSL lightness by `1 + factor`.
 *
 * Accepts any CSS colour string (see {@link parseToSrgb}).
 *
 * @param color - Any CSS colour string
 * @param factor - Positive values lighten the color, negative values darken it
 * @returns An uppercase sRGB hex string (`#RRGGBB`)
 * @throws {Error} If `color` is not a CSS colour
 *
 * @example
 * ```typescript
 * const lighterBlue = altColor('#0000ff', 0.2); // "#3333FF"
 * const darkerRed = altColor('#ff0000', -0.3); // Darkens red by 30%
 * ```
 */
export function altColor(color: string, factor: number): string {
  const { h, s, l } = toHsl(parseToSrgb(color));
  // Lightness past 1 or below 0 converts to channels all at or past white or black, and
  // formatHex clamps them, so the scaled lightness needs no clamp of its own.
  return formatHex({ mode: "hsl", h, s, l: l * (1 + factor) }).toUpperCase();
}

export function hexToRgbArray(color: string): [number, number, number] {
  const c = Color(color);
  return [c.red(), c.green(), c.blue()];
}

export function randomHexString(
  constrainLuminosity?: number,
  constrainSaturation?: number,
): string {
  const h = Math.floor(Math.random() * 255);
  const s = Math.floor(constrainSaturation ? constrainSaturation * 100 : Math.random() * 100);
  const l = Math.floor(constrainLuminosity ? constrainLuminosity * 100 : Math.random() * 100);
  return Color({ h, s, l }).hex() as string;
}

/**
 * Compute normalized chroma (0..1) from an RGB tuple.
 *  - 0 means perfectly gray
 *  - 1 means maximum colorfulness
 */
export function rgbChroma([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (max - min) / 255;
}

/**
 * Compute lightness (0..1) from an RGB tuple using (max+min)/2.
 *  - 0 is black
 *  - 1 is white
 */
export function rgbLightness([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (max + min) / (2 * 255);
}

/**
 * Compute chroma from any CSS color string.
 */
export function colorChroma(color: string): number {
  return rgbChroma(hexToRgbArray(color));
}

/**
 * Compute lightness from any CSS color string.
 */
export function colorLightness(color: string): number {
  return rgbLightness(hexToRgbArray(color));
}

export interface BlendHeuristicOptions {
  chromaCutoff?: number; // default 0.08
  minLightness?: number; // default 0.28
  maxLightness?: number; // default 0.75
}

/**
 * Decide whether mix-blend-difference is likely to improve contrast for a given color.
 * Disables blending for near-neutral, mid-lightness colors (e.g., #737373),
 * where difference blending tends to reduce contrast.
 *
 * Returns false for undefined/unparseable colors as a safe default.
 */
export function shouldUseBlendForLabelColor(
  color?: string | null,
  opts?: BlendHeuristicOptions,
): boolean {
  if (!color) return false;
  let rgb: [number, number, number];
  try {
    rgb = hexToRgbArray(color);
  } catch {
    // If the color can't be parsed (e.g., a CSS var), default to no blending.
    return false;
  }
  const chroma = rgbChroma(rgb);
  const lightness = rgbLightness(rgb);
  const { chromaCutoff = 0.08, minLightness = 0.28, maxLightness = 0.75 } = opts ?? {};
  const isNearGray = chroma < chromaCutoff;
  const isMidLightness = lightness > minLightness && lightness < maxLightness;
  return !(isNearGray && isMidLightness);
}

/**
 * Convenience helper to detect a near-neutral, mid-lightness color.
 */
export function isNearNeutralMid(color: string, opts?: BlendHeuristicOptions): boolean {
  const { chromaCutoff = 0.08, minLightness = 0.28, maxLightness = 0.75 } = opts ?? {};
  const c = colorChroma(color);
  const l = colorLightness(color);
  return c < chromaCutoff && l > minLightness && l < maxLightness;
}
