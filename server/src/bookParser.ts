export type ParsedChapter = { title: string; sentences: string[] };

const NUM = "\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty";
const HEADING = new RegExp(`^(unit|lesson|chapter)\\s+(${NUM})\\b`, "i");

// Keeps English text only: drops Bangla lines, bare page numbers and blank lines.
export function cleanLines(page: string): string[] {
  return page
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !/[\u0980-\u09FF]/.test(l) && !/^\d{1,3}$/.test(l));
}

export function toSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+["')]?/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length <= 400 && s.split(" ").length >= 3 && /[a-z]/i.test(s));
}

const isHeading = (l: string) => l.length <= 70 && HEADING.test(l);

export function splitChapters(pages: string[], byPage = false): { chapters: ParsedChapter[]; mode: "headings" | "pages" } {
  const clean = pages.map(cleanLines);
  let result: ParsedChapter[] = [];
  let mode: "headings" | "pages" = "headings";

  if (!byPage) {
    const parts: { title: string; lines: string[] }[] = [];
    let cur = { title: "Introduction", lines: [] as string[] };
    for (const lines of clean) {
      for (const l of lines) {
        if (isHeading(l)) {
          if (l === cur.title) continue; // the same heading repeated at the top of every page
          parts.push(cur);
          cur = { title: l, lines: [] };
        } else cur.lines.push(l);
      }
    }
    parts.push(cur);
    // Chapters with fewer than 4 sentences are table-of-contents entries or front matter.
    result = parts
      .map((c) => ({ title: c.title, sentences: toSentences(c.lines.join(" ")) }))
      .filter((c) => c.sentences.length >= 4);
  }

  if (byPage || result.length < 2) {
    mode = "pages";
    result = [];
    for (let i = 0; i < clean.length; i += 2) {
      const sentences = toSentences(clean.slice(i, i + 2).flat().join(" "));
      if (sentences.length >= 4) result.push({ title: `PDF pages ${i + 1}-${Math.min(i + 2, clean.length)}`, sentences });
    }
  }

  const seen = new Map<string, number>();
  const chapters = result.map((c) => {
    const n = (seen.get(c.title) ?? 0) + 1;
    seen.set(c.title, n);
    return n > 1 ? { ...c, title: `${c.title} (${n})` } : c;
  });
  return { chapters, mode };
}
