import Color from "color";
import { describe, expect, it } from "vitest";
import { alpha, altColor, hslToRgba, rgbToRgba } from "./colors";

describe("rgbToRgba", () => {
  it("reads three comma-separated components, alone or inside rgb()", () => {
    expect(rgbToRgba("10, 20, 30", 0.5)).toBe("rgba(10, 20, 30, 0.50)");
    expect(rgbToRgba("rgb(255,0,128)", 1)).toBe("rgba(255, 0, 128, 1.00)");
  });

  it("refuses a component longer than three digits instead of reading part of it", () => {
    expect(() => rgbToRgba("1234, 5, 6", 1)).toThrow("Invalid RGB color.");
    expect(() => rgbToRgba("1, 2, 3456", 1)).toThrow("Invalid RGB color.");
  });

  it("stays linear on a long run of digits", () => {
    const started = performance.now();
    expect(() => rgbToRgba("9".repeat(100_000), 1)).toThrow("Invalid RGB color.");
    expect(performance.now() - started).toBeLessThan(1_000);
  });
});

describe("hslToRgba", () => {
  it("reads three comma-separated components", () => {
    expect(hslToRgba("0, 100, 50", 1)).toMatch(/^rgba\(/);
  });

  it("refuses a malformed value", () => {
    expect(() => hslToRgba("120 50 50", 1)).toThrow("Invalid HSL color.");
  });
});

describe("alpha", () => {
  it.each([
    ["hex", "#3498db"],
    ["short hex", "#39d"],
    ["named", "steelblue"],
    ["comma rgb", "rgb(52, 152, 219)"],
    ["space rgb with alpha", "rgb(52 152 219 / 20%)"],
    ["comma hsl", "hsl(204, 70%, 53%)"],
    ["space hsl", "hsl(204 70% 53%)"],
    ["space hsl with alpha", "hsl(204deg 70% 53% / 0.3)"],
    ["oklch", "oklch(62.8% 0.258 29.23)"],
    ["out-of-gamut oklch", "oklch(0.7 0.4 150)"],
  ])("gives a %s colour the requested opacity as sRGB rgba()", (_, color) => {
    expect(alpha(color, 0.5)).toMatch(/^rgba\((\d{1,3}), (\d{1,3}), (\d{1,3}), 0\.5\)$/);
    for (const channel of /^rgba\((\d+), (\d+), (\d+)/.exec(alpha(color, 0.5))!.slice(1)) {
      expect(Number(channel)).toBeLessThanOrEqual(255);
    }
  });

  it("reads each syntax to the same colour", () => {
    expect(alpha("#3498db", 0.5)).toBe("rgba(52, 152, 219, 0.5)");
    expect(alpha("rgb(52 152 219 / 20%)", 0.5)).toBe("rgba(52, 152, 219, 0.5)");
    expect(alpha("hsl(204, 70%, 53%)", 0.5)).toBe("rgba(51, 152, 219, 0.5)");
    expect(alpha("hsl(204 70% 53%)", 0.5)).toBe("rgba(51, 152, 219, 0.5)");
    expect(alpha("oklch(62.8% 0.258 29.23)", 0.7)).toBe("rgba(255, 0, 0, 0.7)");
  });

  it("reads hsl() with unitless saturation and lightness as percentages", () => {
    expect(alpha("hsl(204, 70, 53)", 0.5)).toBe("rgba(51, 152, 219, 0.5)");
    expect(alpha("hsla(0,100,50,0.2)", 0.5)).toBe("rgba(255, 0, 0, 0.5)");
    // Only the saturation unitless.
    expect(alpha("hsl(204, 70, 53%)", 0.5)).toBe("rgba(51, 152, 219, 0.5)");
    expect(alpha("hsla(0,100,50%,0.2)", 0.5)).toBe("rgba(255, 0, 0, 0.5)");
    // Only the lightness unitless.
    expect(alpha("hsl(204, 70%, 53)", 0.5)).toBe("rgba(51, 152, 219, 0.5)");
  });

  it("maps an out-of-gamut colour by reducing chroma, not by clipping channels", () => {
    // Clipping each channel gives rgba(0, 214, 0); the CSS gamut mapping keeps the hue.
    expect(alpha("oklch(0.7 0.4 150)", 1)).toBe("rgba(0, 194, 72, 1)");
    expect(altColor("oklch(0.7 0.4 150)", 0)).toBe("#00C248");
  });

  it("refuses a string that is not a colour", () => {
    expect(() => alpha("var(--accent)", 0.5)).toThrow("Unsupported color format");
  });
});

describe("altColor", () => {
  it("lightens and darkens by scaling HSL lightness, as uppercase hex", () => {
    expect(altColor("#0000ff", 0.2)).toBe("#3333FF");
    expect(altColor("#ff0000", -0.5)).toBe("#800000");
    expect(altColor("#ffffff", 0.5)).toBe("#FFFFFF");
    expect(altColor("#3498db", 5)).toBe("#FFFFFF");
    expect(altColor("#3498db", -5)).toBe("#000000");
  });

  it.each([
    "#39d",
    "rgb(52 152 219)",
    "hsl(204, 70%, 53%)",
    "hsl(204 70% 53%)",
    "oklch(62.8% 0.258 29.23)",
    "oklch(0.7 0.4 150)",
  ])("accepts %s", (color) => {
    expect(altColor(color, -0.2)).toMatch(/^#[0-9A-F]{6}$/);
    expect(altColor(color, 0.2)).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("matches the color library's lighten/darken on hex within one 8-bit step", () => {
    const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 0; i < 512; i++) {
      const hex = `#${(((i * 2654435761) >>> 8) & 0xffffff).toString(16).padStart(6, "0")}`;
      for (const factor of [-0.3, -0.1, 0.1, 0.4]) {
        const reference = factor > 0 ? Color(hex).lighten(factor) : Color(hex).darken(-factor);
        const actual = channels(altColor(hex, factor));
        channels(reference.hex()).forEach((expected, c) => {
          expect(Math.abs(actual[c] - expected), `${hex} × ${factor}`).toBeLessThanOrEqual(1);
        });
      }
    }
  });

  it("refuses a string that is not a colour", () => {
    expect(() => altColor("currentColor", 0.2)).toThrow("Unsupported color format");
  });
});
