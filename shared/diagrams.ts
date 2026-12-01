export const MAX_CAPTURED_DIAGRAMS = 8;
export const MAX_CAPTURED_SVG_LENGTH = 1_000_000;
export const MAX_DIAGRAM_SUMMARY_LENGTH = 500;

export interface CapturedDiagram {
  id: string;
  svg: string;
  summary: string;
}

export function svgDiagramMarker(id: string, summary: string): string {
  const compact = summary.replace(/[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  return `[SVG diagram ${id}${compact ? `: ${compact}` : ''}]`;
}

export function parseSvgDiagramMarker(value: string): string | undefined {
  const match = value.match(/^\[SVG diagram (diagram-\d+)(?:: [^\]]*)?\]$/);
  return match?.[1];
}

export function normalizeCapturedDiagrams(value: unknown): CapturedDiagram[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  const diagrams: CapturedDiagram[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== 'object') continue;
    const typed = candidate as Record<string, unknown>;
    if (
      typeof typed.id !== 'string' ||
      !/^diagram-\d+$/.test(typed.id) ||
      ids.has(typed.id) ||
      typeof typed.svg !== 'string' ||
      !typed.svg.trim() ||
      typed.svg.length > MAX_CAPTURED_SVG_LENGTH
    ) {
      continue;
    }
    ids.add(typed.id);
    diagrams.push({
      id: typed.id,
      svg: typed.svg,
      summary:
        typeof typed.summary === 'string'
          ? typed.summary.replace(/\s+/g, ' ').trim().slice(0, MAX_DIAGRAM_SUMMARY_LENGTH)
          : '',
    });
    if (diagrams.length >= MAX_CAPTURED_DIAGRAMS) break;
  }
  return diagrams;
}
