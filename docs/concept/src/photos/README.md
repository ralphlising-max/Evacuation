# Photo assets used in the design concept

Eight stills extracted from the four ZIP archives in the repository root, cropped to a
consistent aspect ratio and re-encoded for web use. **These are your photographs** — the
concept makes no claim beyond re-framing them.

To regenerate from the archives:

```bash
unzip -o CEIT.zip  -d /tmp/assets/CEIT
unzip -o DCEEE.zip -d /tmp/assets/DCEEE
unzip -o DIET.zip  -d /tmp/assets/DIET
unzip -o DIT.zip   -d /tmp/assets/DIT
# then re-crop with ImageMagick or Pillow to 880x550 (16:10) / 560x420 (4:3)
```

| File | Source (in ZIP) | Shows |
|---|---|---|
| `ceit.jpg` | `933332918_1150241134665435_4093851818642012389_n.jpg` | Front approach & covered walkway, motor pool |
| `dceee.jpg` | `928598449_2766858347103968_7675530130618909484_n.jpg` | Façade, glass stair tower, parking |
| `diet.jpg` | `930873369_2670349406737193_5127133409276569830_n.jpg` | Red-canopy façade & open walkway |
| `dit.jpg` | `928419464_1127216116857572_1672155026874803591_n.jpg` | Green/white façade, five storeys, main stairs |
| `ceit-corr.jpg` | `931795226_1800019864442568_840619057611874622_n.jpg` | Interior corridor, first floor |
| `dceee-corr.jpg` | `933012142_2230666291207068_4289056964867438323_n.jpg` | Green interior corridor |
| `diet-corr.jpg` | `931837425_1912254536859606_4506814021794478592_n.jpg` | Concrete walkway / corridor |
| `dit-exit.jpg` | `925324651_1930051561310708_6335643535836750007_n.jpg` | EXIT signage in ground-floor corridor |

Sizes: 466 KB total, all progressive JPEG.

## Not yet used

The remaining ~52 photographs are still in the ZIPs. They are useful for phase 2, where each
building detail page should have a small interior gallery (stairwell, lobby, corridor, exit
signage) so a user can recognise where they are. Candidates worth pulling out:

- **CEIT** — `931030930`, `931030935` (stairwells), `932213653` + `933909155` (corridors),
  `931690977` (lobby with the glass entrance).
- **DCEEE** — `927313583`, `928255042`, `929815270` (stairwells, three different flights),
  `935654600` (main lobby doors), `934631283` (corridor).
- **DIET** — `926945546`, `932628535` (stairwells), `926869230` (open walkway),
  `935515622` (below-grade stair).
- **DIT** — `930014141` + `929311899` (the large workshop hall), `934021000` (elevator lobby
  with seating), `931214512` (corridor).
