// Original seeded-demo artwork: flat SVG field-guide plates rendered in-app
// from each asset's stored art parameters. The same string is used for the
// on-screen plate and for the exported .svg file, so what you review is
// exactly what you export.

export interface ArtParams {
  bg: string;
  bg2: string;
  primary: string;
  secondary: string;
  accent: string;
  ground: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  flip: boolean;
  extraAppendages: boolean;
  textArtefact: boolean;
  darkOverlay: number;
  blank: boolean;
}

export interface ArtworkAsset {
  motif: string;
  width: number;
  height: number;
  artParams: ArtParams;
}

function reeds(p: ArtParams, h: number): string {
  let out = "";
  const xs = [18, 34, 52, 348, 366, 384];
  xs.forEach((x, i) => {
    const top = h - 90 - ((i * 37) % 50);
    out += `<path d="M${x} ${h} Q ${x + (i % 2 ? 6 : -6)} ${(top + h) / 2} ${x + (i % 2 ? 10 : -10)} ${top}" stroke="${p.primary}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.55"/>`;
    out += `<ellipse cx="${x + (i % 2 ? 10 : -10)}" cy="${top - 8}" rx="5" ry="13" fill="${p.accent}" opacity="0.8"/>`;
  });
  return out;
}

function subject(motif: string, p: ArtParams): string {
  const extra = p.extraAppendages;
  switch (motif) {
    case "moth": {
      const wings = `
        <ellipse cx="-52" cy="-28" rx="58" ry="34" fill="${p.secondary}" opacity="0.75" transform="rotate(-24 -52 -28)"/>
        <ellipse cx="52" cy="-28" rx="58" ry="34" fill="${p.secondary}" opacity="0.75" transform="rotate(24 52 -28)"/>
        <ellipse cx="-44" cy="26" rx="46" ry="26" fill="${p.ground}" opacity="0.65" transform="rotate(20 -44 26)"/>
        <ellipse cx="44" cy="26" rx="46" ry="26" fill="${p.ground}" opacity="0.65" transform="rotate(-20 44 26)"/>
        ${extra ? `<ellipse cx="-70" cy="2" rx="40" ry="20" fill="${p.accent}" opacity="0.7" transform="rotate(-6 -70 2)"/><ellipse cx="70" cy="2" rx="40" ry="20" fill="${p.accent}" opacity="0.7" transform="rotate(6 70 2)"/>` : ""}
        <circle cx="-58" cy="-34" r="9" fill="${p.accent}"/><circle cx="58" cy="-34" r="9" fill="${p.accent}"/>
        <circle cx="-40" cy="24" r="6" fill="${p.accent}"/><circle cx="40" cy="24" r="6" fill="${p.accent}"/>`;
      return `${wings}
        <ellipse cx="0" cy="0" rx="13" ry="46" fill="${p.primary}"/>
        <circle cx="0" cy="-50" r="12" fill="${p.primary}"/>
        <path d="M-4 -58 Q -30 -86 -48 -88" stroke="${p.primary}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M4 -58 Q 30 -86 48 -88" stroke="${p.primary}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="-49" cy="-88" r="5" fill="${p.accent}"/><circle cx="49" cy="-88" r="5" fill="${p.accent}"/>`;
    }
    case "lantern-plant": {
      const pods: Array<[number, number]> = [
        [-56, -58],
        [0, -84],
        [56, -58],
        [-34, -16],
        [34, -16],
      ];
      return `
        <path d="M0 78 L0 -30" stroke="${p.primary}" stroke-width="13" stroke-linecap="round"/>
        <path d="M0 -6 Q -40 -30 -56 -52 M0 -24 Q 0 -56 0 -78 M0 -6 Q 40 -30 56 -52 M0 22 Q -26 4 -34 -10 M0 22 Q 26 4 34 -10" stroke="${p.primary}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <ellipse cx="-66" cy="34" rx="34" ry="13" fill="${p.secondary}" transform="rotate(-18 -66 34)"/>
        <ellipse cx="66" cy="34" rx="34" ry="13" fill="${p.secondary}" transform="rotate(18 66 34)"/>
        ${pods
          .map(
            ([x, y]) =>
              `<circle cx="${x}" cy="${y}" r="24" fill="${p.accent}" opacity="0.35"/><path d="M${x} ${y - 20} Q ${x + 17} ${y} ${x} ${y + 22} Q ${x - 17} ${y} ${x} ${y - 20}" fill="${p.accent}"/><path d="M${x - 8} ${y - 14} Q ${x} ${y} ${x - 8} ${y + 15} M${x + 8} ${y - 14} Q ${x} ${y} ${x + 8} ${y + 15}" stroke="${p.primary}" stroke-width="2.5" fill="none" opacity="0.6"/>`,
          )
          .join("")}`;
    }
    case "mudskipper": {
      return `
        <ellipse cx="0" cy="66" rx="105" ry="22" fill="${p.primary}" opacity="0.5"/>
        <path d="M-84 30 Q -118 6 -126 -22 Q -96 -8 -78 8 Z" fill="${p.secondary}"/>
        <path d="M-88 34 Q -30 -6 44 -2 Q 92 2 96 30 Q 92 56 40 58 L-60 56 Q -90 52 -88 34Z" fill="${p.secondary}"/>
        <path d="M-58 2 Q -34 -78 26 -84 Q 30 -34 8 0 Q -30 8 -58 2Z" fill="${p.accent}" opacity="0.9"/>
        <path d="M-44 -6 Q -28 -58 12 -72 M-22 -2 Q -12 -44 18 -58" stroke="${p.primary}" stroke-width="3" fill="none" opacity="0.55"/>
        <path d="M-30 54 L-44 76 M28 56 L20 78" stroke="${p.primary}" stroke-width="9" stroke-linecap="round"/>
        ${extra ? `<path d="M-2 56 L-8 80 M54 52 L62 74" stroke="${p.primary}" stroke-width="9" stroke-linecap="round"/>` : ""}
        <circle cx="66" cy="-14" r="13" fill="${p.bg}"/><circle cx="69" cy="-14" r="6.5" fill="${p.primary}"/>
        <circle cx="40" cy="-20" r="11" fill="${p.bg}"/><circle cx="43" cy="-20" r="5.5" fill="${p.primary}"/>
        <path d="M74 34 Q 88 38 94 30" stroke="${p.primary}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="-30" cy="26" r="5" fill="${p.primary}" opacity="0.5"/><circle cx="2" cy="36" r="4" fill="${p.primary}" opacity="0.5"/><circle cx="34" cy="24" r="5" fill="${p.primary}" opacity="0.5"/>`;
    }
    case "frog": {
      const leg = (x: number, flipSign: number) =>
        `<path d="M${x} 34 Q ${x + 34 * flipSign} 44 ${x + 40 * flipSign} 68" stroke="${p.primary}" stroke-width="15" fill="none" stroke-linecap="round"/>`;
      return `
        <ellipse cx="0" cy="72" rx="98" ry="20" fill="${p.ground}" opacity="0.75"/>
        ${leg(-52, -1)}${leg(52, 1)}
        ${extra ? `${leg(-30, -1)}${leg(30, 1)}` : ""}
        <ellipse cx="0" cy="8" rx="72" ry="58" fill="${p.primary}"/>
        <ellipse cx="0" cy="34" rx="44" ry="32" fill="${p.accent}" opacity="0.85"/>
        <circle cx="-34" cy="-46" r="19" fill="${p.primary}"/><circle cx="34" cy="-46" r="19" fill="${p.primary}"/>
        <circle cx="-34" cy="-48" r="12" fill="${p.bg}"/><circle cx="34" cy="-48" r="12" fill="${p.bg}"/>
        <circle cx="-34" cy="-48" r="6" fill="#17352e"/><circle cx="34" cy="-48" r="6" fill="#17352e"/>
        <path d="M-30 -8 Q 0 8 30 -8" stroke="#17352e" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.65"/>
        ${[
          [-46, -18],
          [-18, -30],
          [14, -34],
          [44, -14],
          [-56, 12],
          [56, 14],
          [0, -16],
        ]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${p.secondary}"/>`)
          .join("")}`;
    }
    case "bird": {
      return `
        <path d="M-96 84 Q -20 40 70 -34" stroke="${p.ground}" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M-52 22 Q -90 66 -118 74 Q -84 30 -66 8Z" fill="${p.ground}"/>
        <ellipse cx="6" cy="-6" rx="58" ry="44" fill="${p.secondary}" transform="rotate(-16 6 -6)"/>
        <ellipse cx="16" cy="8" rx="38" ry="28" fill="${p.accent}" transform="rotate(-16 16 8)"/>
        <path d="M-16 -26 Q 26 -34 40 4 Q 4 22 -26 8 Q -34 -12 -16 -26Z" fill="${p.ground}"/>
        <circle cx="58" cy="-44" r="27" fill="${p.secondary}"/>
        <path d="M44 -66 Q 52 -96 78 -100 Q 66 -76 66 -62Z" fill="${p.primary}"/>
        <path d="M82 -48 L116 -38 L82 -30Z" fill="${p.primary}"/>
        <circle cx="64" cy="-48" r="5.5" fill="#17352e"/>
        <path d="M2 34 L-4 52 M22 30 L20 50" stroke="${p.primary}" stroke-width="5" stroke-linecap="round"/>`;
    }
    case "fern": {
      let fronds = "";
      const angles = [-72, -48, -24, 0, 24, 48, 72];
      for (const a of angles) {
        const rad = (a * Math.PI) / 180;
        const len = a === 0 ? 118 : 104 - Math.abs(a) * 0.25;
        const ex = Math.sin(rad) * len;
        const ey = 66 - Math.cos(rad) * len;
        const cx = Math.sin(rad) * len * 0.45;
        const cy = 66 - Math.cos(rad) * len * 0.72;
        fronds += `<path d="M0 66 Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${p.primary}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
        for (let t = 0.3; t < 1; t += 0.16) {
          const px = 2 * (1 - t) * t * cx + t * t * ex;
          const py = (1 - t) * (1 - t) * 66 + 2 * (1 - t) * t * cy + t * t * ey;
          const leaf = 20 * (1 - t) + 6;
          fronds += `<ellipse cx="${(px - leaf / 2).toFixed(1)}" cy="${py.toFixed(1)}" rx="${leaf.toFixed(1)}" ry="5" fill="${p.secondary}" opacity="0.85" transform="rotate(${a - 28} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
          fronds += `<ellipse cx="${(px + leaf / 2).toFixed(1)}" cy="${py.toFixed(1)}" rx="${leaf.toFixed(1)}" ry="5" fill="${p.secondary}" opacity="0.85" transform="rotate(${a + 28} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
        }
      }
      return `${fronds}<path d="M-8 84 L0 58 L8 84Z" fill="${p.ground}"/>`;
    }
    case "eel": {
      return `
        <ellipse cx="-70" cy="78" rx="42" ry="14" fill="${p.ground}" opacity="0.7"/>
        <ellipse cx="58" cy="84" rx="52" ry="15" fill="${p.ground}" opacity="0.7"/>
        <path d="M-104 44 Q -52 -44 6 6 Q 52 46 88 -34" stroke="${p.accent}" stroke-width="30" fill="none" stroke-linecap="round" opacity="0.55"/>
        <path d="M-104 44 Q -52 -44 6 6 Q 52 46 88 -34" stroke="${p.primary}" stroke-width="19" fill="none" stroke-linecap="round"/>
        <circle cx="92" cy="-40" r="17" fill="${p.primary}"/>
        <circle cx="98" cy="-45" r="4.5" fill="${p.bg}"/>
        <path d="M104 -32 Q 114 -28 118 -34" stroke="${p.bg}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        ${[-70, -34, 4, 42]
          .map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 8 : -8}" r="4" fill="${p.secondary}"/>`)
          .join("")}
        <circle cx="-88" cy="-52" r="6" fill="${p.secondary}" opacity="0.7"/><circle cx="-70" cy="-72" r="4" fill="${p.secondary}" opacity="0.7"/><circle cx="30" cy="-62" r="5" fill="${p.secondary}" opacity="0.7"/>`;
    }
    case "snail": {
      return `
        <path d="M84 92 L84 -84" stroke="${p.secondary}" stroke-width="9" stroke-linecap="round"/>
        <ellipse cx="84" cy="-66" rx="26" ry="10" fill="${p.secondary}" transform="rotate(-24 84 -66)"/>
        <path d="M-96 66 Q -30 40 52 52 Q 92 58 90 74 Q 88 88 40 88 L-70 88 Q -102 84 -96 66Z" fill="${p.secondary}"/>
        <circle cx="-22" cy="-6" r="66" fill="${p.primary}"/>
        <circle cx="-22" cy="-6" r="50" fill="${p.accent}"/>
        <circle cx="-22" cy="-6" r="35" fill="${p.primary}"/>
        <circle cx="-22" cy="-6" r="21" fill="${p.accent}"/>
        <circle cx="-22" cy="-6" r="9" fill="${p.primary}"/>
        <path d="M62 52 Q 74 18 92 6 M48 54 Q 52 22 64 8" stroke="${p.secondary}" stroke-width="7" fill="none" stroke-linecap="round"/>
        ${extra ? `<path d="M56 53 Q 64 20 78 8" stroke="${p.secondary}" stroke-width="7" fill="none" stroke-linecap="round"/>` : ""}
        <circle cx="94" cy="4" r="7" fill="${p.primary}"/><circle cx="66" cy="6" r="7" fill="${p.primary}"/>
        ${extra ? `<circle cx="80" cy="6" r="7" fill="${p.primary}"/>` : ""}`;
    }
    case "beetle": {
      const legsPerSide = extra ? 5 : 3;
      let legs = "";
      for (let i = 0; i < legsPerSide; i++) {
        const y = -34 + i * (extra ? 22 : 34);
        legs += `<path d="M-44 ${y} Q -84 ${y - 8} -98 ${y + 16}" stroke="${p.ground}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
        legs += `<path d="M44 ${y} Q 84 ${y - 8} 98 ${y + 16}" stroke="${p.ground}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      }
      return `
        <ellipse cx="-84" cy="72" rx="46" ry="15" fill="${p.accent}" opacity="0.65" transform="rotate(-14 -84 72)"/>
        <ellipse cx="84" cy="76" rx="50" ry="16" fill="${p.ground}" opacity="0.55" transform="rotate(12 84 76)"/>
        ${legs}
        <ellipse cx="0" cy="4" rx="54" ry="72" fill="${p.primary}"/>
        <path d="M0 -66 L0 74" stroke="${p.ground}" stroke-width="5"/>
        <path d="M-50 -20 Q 0 -2 50 -20 M-52 22 Q 0 40 52 22" stroke="${p.secondary}" stroke-width="5" fill="none" opacity="0.8"/>
        <circle cx="-24" cy="-34" r="8" fill="${p.accent}"/><circle cx="24" cy="-34" r="8" fill="${p.accent}"/>
        <circle cx="-26" cy="44" r="7" fill="${p.accent}"/><circle cx="26" cy="44" r="7" fill="${p.accent}"/>
        <circle cx="0" cy="-78" r="22" fill="${p.ground}"/>
        <path d="M-10 -94 Q -34 -116 -52 -114 M10 -94 Q 34 -116 52 -114" stroke="${p.ground}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="-9" cy="-82" r="4.5" fill="${p.accent}"/><circle cx="9" cy="-82" r="4.5" fill="${p.accent}"/>`;
    }
    case "lily": {
      let petals = "";
      const angles = [-64, -38, -14, 14, 38, 64];
      for (const a of angles) {
        petals += `<ellipse cx="0" cy="-40" rx="21" ry="52" fill="${p.primary}" opacity="0.92" transform="rotate(${a} 0 6)"/>`;
      }
      return `
        <ellipse cx="0" cy="58" rx="112" ry="26" fill="none" stroke="${p.secondary}" stroke-width="3" opacity="0.55"/>
        <ellipse cx="0" cy="58" rx="80" ry="18" fill="none" stroke="${p.secondary}" stroke-width="3" opacity="0.7"/>
        <path d="M-96 52 A 98 30 0 1 0 96 52 L 18 58 Z" fill="${p.ground}"/>
        ${petals}
        <ellipse cx="0" cy="-34" rx="19" ry="44" fill="${p.bg}"/>
        <circle cx="0" cy="-2" r="15" fill="${p.accent}"/>
        ${[-8, 0, 8].map((x) => `<circle cx="${x}" cy="-10" r="3.5" fill="${p.secondary}"/>`).join("")}`;
    }
    default:
      return `<circle cx="0" cy="0" r="52" fill="${p.primary}"/><circle cx="0" cy="0" r="30" fill="${p.accent}"/>`;
  }
}

export function artworkSvg(asset: ArtworkAsset, title: string): string {
  const p = asset.artParams;
  const w = 400;
  const h = Math.round((400 * asset.height) / asset.width);
  const cx = 200 + p.offsetX;
  const cy = h / 2 + 6 + p.offsetY;
  const sx = p.scale * (p.flip ? -1 : 1);
  const subjectOpacity = p.blank ? 0.16 : 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${asset.width}" height="${asset.height}" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.bg}"/>
      <stop offset="1" stop-color="${p.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  <circle cx="332" cy="52" r="26" fill="${p.accent}" opacity="${p.blank ? 0.25 : 0.85}"/>
  <path d="M0 ${h - 74} Q 90 ${h - 116} 190 ${h - 82} T 400 ${h - 92} L400 ${h} L0 ${h} Z" fill="${p.ground}" opacity="0.4"/>
  <path d="M0 ${h - 40} Q 110 ${h - 62} 220 ${h - 44} T 400 ${h - 52} L400 ${h} L0 ${h} Z" fill="${p.ground}" opacity="0.65"/>
  ${p.blank ? "" : reeds(p, h)}
  <g transform="translate(${cx} ${cy}) scale(${sx} ${p.scale})" opacity="${subjectOpacity}">
    ${subject(asset.motif, p)}
  </g>
  ${
    p.textArtefact
      ? `<text x="36" y="${h - 26}" font-family="Georgia, serif" font-size="27" letter-spacing="3" fill="${p.primary}" opacity="0.75" transform="rotate(-3 36 ${h - 26})">RIVRBANK F1ELD N0TES</text>`
      : ""
  }
  ${p.darkOverlay > 0 ? `<rect width="${w}" height="${h}" fill="#0a1410" opacity="${p.darkOverlay}"/>` : ""}
</svg>`;
}
