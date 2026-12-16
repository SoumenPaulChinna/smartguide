export type Mood = "happy" | "think" | "cheer" | "sleepy" | "oops";

// Gyani the owl, drawn as plain SVG so it needs no image files. Moods change the eyes, beak, wings and extras.
export function mascotSvg(mood: Mood = "happy"): string {
  const up = mood === "cheer";
  const look = mood === "think" ? [-5, -6] : [0, 0];
  const eyes =
    mood === "sleepy"
      ? `<path d="M48 82q14 12 28 0M84 82q14 12 28 0" fill="none" stroke="#14211A" stroke-width="4" stroke-linecap="round"/>`
      : `<g class="blink"><circle cx="${64 + look[0]}" cy="${82 + look[1]}" r="${mood === "oops" ? 5 : 8}" fill="#14211A"/><circle cx="${96 + look[0]}" cy="${82 + look[1]}" r="${mood === "oops" ? 5 : 8}" fill="#14211A"/><circle cx="${67 + look[0]}" cy="${79 + look[1]}" r="2.6" fill="#fff"/><circle cx="${99 + look[0]}" cy="${79 + look[1]}" r="2.6" fill="#fff"/></g>`;
  const beak =
    mood === "cheer"
      ? `<path d="M71 91H89L80 101Z" fill="#F2A93B"/><path d="M73 101Q80 115 87 101Z" fill="#C2410C"/>`
      : mood === "oops"
      ? `<path d="M73 91H87L80 101Z" fill="#F2A93B"/><ellipse cx="80" cy="108" rx="4.5" ry="5.5" fill="#C2410C"/>`
      : `<path d="M73 91H87L80 103Z" fill="#F2A93B"/>`;
  const wings = up
    ? `<path d="M38 98Q12 82 18 54Q36 68 48 92Z" fill="#0A6A41"/><path d="M122 98Q148 82 142 54Q124 68 112 92Z" fill="#0A6A41"/>`
    : `<path d="M36 100Q18 118 34 142Q46 128 46 104Z" fill="#0A6A41"/><path d="M124 100Q142 118 126 142Q114 128 114 104Z" fill="#0A6A41"/>`;
  const extras =
    mood === "cheer"
      ? `<path d="M24 30l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFC83D"/><path d="M138 22l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#FF7AA8"/><circle cx="144" cy="64" r="3" fill="#4DA3FF"/><circle cx="14" cy="76" r="3" fill="#8B6CF0"/>`
      : mood === "think"
      ? `<circle cx="128" cy="62" r="3" fill="#fff" stroke="#14211A" stroke-width="1.5"/><circle cx="136" cy="50" r="5" fill="#fff" stroke="#14211A" stroke-width="1.5"/><circle cx="138" cy="28" r="17" fill="#fff" stroke="#14211A" stroke-width="2"/><text x="138" y="35" text-anchor="middle" font-size="22" font-weight="700" fill="#14211A" font-family="Fredoka, Inter, sans-serif">?</text>`
      : mood === "sleepy"
      ? `<text x="122" y="52" font-size="24" font-weight="700" fill="#4A5B50" font-family="Fredoka, Inter, sans-serif">z</text><text x="138" y="32" font-size="17" font-weight="700" fill="#4A5B50" font-family="Fredoka, Inter, sans-serif">z</text>`
      : mood === "oops"
      ? `<path d="M126 58q9 13 0 20q-9-7 0-20z" fill="#7DD3FC" stroke="#0EA5E9" stroke-width="1.5"/>`
      : "";
  return `<svg viewBox="0 0 160 170" xmlns="http://www.w3.org/2000/svg" focusable="false">
<ellipse cx="80" cy="164" rx="38" ry="5" fill="rgba(15,31,23,.14)"/>
<g fill="#F2A93B"><ellipse cx="66" cy="158" rx="12" ry="5"/><ellipse cx="94" cy="158" rx="12" ry="5"/></g>
<ellipse cx="80" cy="102" rx="48" ry="56" fill="#1FA971"/>
<ellipse cx="80" cy="120" rx="30" ry="34" fill="#D9F2E4"/>
<path d="M68 112q6 6 12 0m0 14q6 6 12 0m-24 0q6 6 12 0" fill="none" stroke="#A9DDC2" stroke-width="3" stroke-linecap="round"/>
${wings}
<circle cx="62" cy="81" r="20" fill="#fff" stroke="#0B7A4B" stroke-width="3"/><circle cx="98" cy="81" r="20" fill="#fff" stroke="#0B7A4B" stroke-width="3"/>
${eyes}${beak}
<g transform="translate(0 -15)"><path d="M34 54L80 32L126 54L80 74Z" fill="#1F2A44"/><path d="M58 62v12q22 12 44 0V62L80 72Z" fill="#2B3A5E"/>
<path d="M80 54L116 58V76" fill="none" stroke="#F2A93B" stroke-width="2.5" stroke-linecap="round"/><circle cx="116" cy="79" r="4.5" fill="#F2A93B"/></g>
${extras}</svg>`;
}
