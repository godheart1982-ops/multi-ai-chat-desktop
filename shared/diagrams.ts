export const MAX_CAPTURED_DIAGRAMS = 8;
export const MAX_CAPTURED_SVG_LENGTH = 1_000_000;
export const MAX_CAPTURED_IMAGE_SRC_LENGTH = 600_000;
export const MAX_CAPTURED_IMAGE_URL_LENGTH = 2_048;
export const MAX_DIAGRAM_SUMMARY_LENGTH = 500;

export interface CapturedDiagram {
  id: string;
  svg?: string;
  imageSrc?: string;
  summary: string;
}

const DATA_IMAGE_SRC_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeCapturedImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (DATA_IMAGE_SRC_RE.test(trimmed)) {
    return trimmed.length <= MAX_CAPTURED_IMAGE_SRC_LENGTH;
  }
  if (trimmed.length > MAX_CAPTURED_IMAGE_URL_LENGTH || !/^https:\/\//i.test(trimmed)) {
    return false;
  }
  if (/[\s<>"]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function svgDiagramMarker(id: string, summary: string): string {
  const compact = summary.replace(/[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  return `[SVG diagram ${id}${compact ? `: ${compact}` : ''}]`;
}

export function imageDiagramMarker(id: string, summary: string): string {
  const compact = summary.replace(/[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  return `[Image ${id}${compact ? `: ${compact}` : ''}]`;
}

export function parseSvgDiagramMarker(value: string): string | undefined {
  const match = value.match(/^\[SVG diagram (diagram-\d+)(?:: [^\]]*)?\]$/);
  return match?.[1];
}

export function parseDiagramMarker(value: string): string | undefined {
  const match = value.match(/^\[(?:SVG diagram|Image) (diagram-\d+)(?:: [^\]]*)?\]$/);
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
      ids.has(typed.id)
    ) {
      continue;
    }
    const svg =
      typeof typed.svg === 'string' && typed.svg.trim() && typed.svg.length <= MAX_CAPTURED_SVG_LENGTH
        ? typed.svg
        : undefined;
    const imageSrc =
      typeof typed.imageSrc === 'string' && isSafeCapturedImageSrc(typed.imageSrc)
        ? typed.imageSrc.trim()
        : undefined;
    if (!svg && !imageSrc) continue;
    ids.add(typed.id);
    const normalized: CapturedDiagram = {
      id: typed.id,
      ...(svg ? { svg } : {}),
      ...(imageSrc ? { imageSrc } : {}),
      summary:
        typeof typed.summary === 'string'
          ? typed.summary.replace(/\s+/g, ' ').trim().slice(0, MAX_DIAGRAM_SUMMARY_LENGTH)
          : '',
    };
    diagrams.push(normalized);
    if (diagrams.length >= MAX_CAPTURED_DIAGRAMS) break;
  }
  return diagrams;
}
