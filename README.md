# The World in One Day — Saturday 28 November 2026

make.fun entry for **"Sum up 28 November's world news in one image"**
(`news-image-20261128`, $100).

## What it is

A single 1024×1024 newspaper front page that sums up Saturday 28 November
2026: **38 stories from 10 regions**, with three illustrated lead scenes
(Kunar school blast, Taiwan votes, Victoria landslide) and a small drawn
pictogram for every story. All 38 stories were reported on 28 November 2026.

Lead stories: the explosion beside a school in Kunar, Afghanistan (10
killed, 110 wounded); Taiwan's local elections (KMT holds Taipei, DPP doubles
its seats, voters back nuclear power); and the Victorian state election
landslide that ended 12 years of Labor rule.

## How it works

`main.ts` (Node 22, stdlib only) draws the whole page from code — a
hand-written 5×7 bitmap font, a small software rasterizer, and a minimal PNG
encoder — and writes it to `$MAKEFUN_OUTPUT_DIR/entry.png`. No network, no
clock, no randomness: running it twice produces byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the entry program (draws and encodes the PNG)
- `LICENSE` — MIT
- `.makefun/owner.json` — wallet claim file

Referral: `hxmaq58c`
