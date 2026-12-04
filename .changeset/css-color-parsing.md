---
"@semio/utils": minor
---

`alpha()` and `altColor()` accept any CSS colour: hex, named colours, `rgb()` and `hsl()` in comma or space syntax (and `hsl(h, s, l)` with unitless percentages, as before), `oklch()` and the other CSS Color 4 functions. A colour outside sRGB is mapped into it. `alpha()` returns `rgba()` with the opacity as given (`0.5`, not `0.50`); `altColor()` still returns uppercase hex, within one 8-bit step of its previous output. A string that is not a colour, such as `var(--x)`, still throws.
