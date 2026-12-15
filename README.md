# Optional profile assets

Add these optional files here if you want the full image/font treatment:

- `avatar.png` — your own square or portrait photo. The renderer uses `sharp` to convert it into the 40×40 red pixel mosaic in the header. If it is missing, the header safely falls back to the Priya pixel monogram.
- `JetBrainsMono-Regular.ttf` — the JetBrains Mono TrueType font. If it is present, the renderer uses `subset-font` to subset and embed the font separately in each SVG. If it is missing, SVGs use the system monospace fallback.

The configured paths are in `profile/config.json`. Do not add private or sensitive images.
