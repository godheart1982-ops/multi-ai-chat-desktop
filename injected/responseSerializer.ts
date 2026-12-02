import {
  imageDiagramMarker,
  isSafeCapturedImageSrc,
  MAX_CAPTURED_DIAGRAMS,
  MAX_CAPTURED_IMAGE_SRC_LENGTH,
  MAX_CAPTURED_SVG_LENGTH,
  MAX_DIAGRAM_SUMMARY_LENGTH,
  svgDiagramMarker,
  type CapturedDiagram,
} from '../shared/diagrams';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

const BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'DD',
  'DETAILS',
  'DIV',
  'DL',
  'DT',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'HEADER',
  'MAIN',
  'NAV',
  'P',
  'SECTION',
]);
const OMITTED_TAGS = new Set(['BUTTON', 'NOSCRIPT', 'SCRIPT', 'STYLE', 'TEMPLATE']);
const TABLE_SECTION_TAGS = new Set(['TBODY', 'TFOOT', 'THEAD']);

interface SerializationContext {
  protectedBlocks: string[];
  diagrams: CapturedDiagram[];
}

export interface SerializedResponse {
  text: string;
  diagrams: CapturedDiagram[];
}

// The finish-time DOM read is authoritative even when the provider revised or shortened its
// answer. The streamed cache is only a fallback when the current response node disappeared.
export function finalResponseText(cached: string, fresh: string | null): string {
  return fresh ?? cached;
}

export function serializeResponseText(root: Element): string {
  return serializeResponse(root).text;
}

export function serializeResponse(root: Element): SerializedResponse {
  const context: SerializationContext = { protectedBlocks: [], diagrams: [] };
  const serialized = normalizeDocument(serializeNode(root, context));
  // A replacer function, not a replacement string: $&, $', $` and $$ inside a code block are
  // expanded by String.replace substitution rules and would rewrite the block with other content.
  const text = context.protectedBlocks.reduce(
    (value, block, index) => value.replace(protectedToken(index), () => block),
    serialized,
  );
  return { text, diagrams: context.diagrams };
}

function serializeNode(node: Node, context: SerializationContext): string {
  if (node.nodeType === TEXT_NODE) return normalizeText(node.textContent ?? '');
  const element = node as Element;
  if (node.nodeType !== ELEMENT_NODE && node.nodeType !== undefined) return '';
  if (typeof element.tagName !== 'string') return '';
  const tag = tagName(element);
  if (OMITTED_TAGS.has(tag)) return '';
  if (isMathRoot(element, tag)) return mathText(element, tag);
  if (tag === 'SVG') return block(serializeSvgDiagram(element, context));
  if (attribute(element, 'aria-hidden') === 'true') return '';
  if (!element.childNodes) return normalizeText(element.textContent ?? '');

  if (tag === 'BR') return '\n';
  if (tag === 'HR') return block('---');
  if (tag === 'PRE') return block(protectCodeBlock(element, context));
  if (tag === 'TABLE') return block(tableToMarkdown(element));
  if (tag === 'DL') return block(serializeDefinitionList(element, context));
  if (tag === 'UL' || tag === 'OL') return block(serializeList(element, tag === 'OL', context, 0));
  if (tag === 'BLOCKQUOTE') return block(serializeBlockquote(element, context));
  if (/^H[1-6]$/.test(tag)) {
    const content = serializeChildren(element, context).trim();
    return content ? block(`${'#'.repeat(Number(tag[1]))} ${content}`) : '';
  }

  const content = serializeChildren(element, context);
  if (tag === 'STRONG' || tag === 'B') return wrapInline(content, '**');
  if (tag === 'EM' || tag === 'I') return wrapInline(content, '*');
  if (tag === 'DEL' || tag === 'S' || tag === 'STRIKE') return wrapInline(content, '~~');
  if (tag === 'CODE') return inlineCode(element.textContent ?? content);
  if (tag === 'A') return serializeLink(element, content);
  if (tag === 'IMG') return block(serializeImageDiagram(element, context));
  if (tag === 'CANVAS' || tag === 'VIDEO') return '';
  if (tag === 'LI') return block(content);
  return BLOCK_TAGS.has(tag) ? block(content) : content;
}

const SVG_STYLE_TAGS = new Set([
  'SVG',
  'G',
  'PATH',
  'RECT',
  'CIRCLE',
  'ELLIPSE',
  'POLYGON',
  'POLYLINE',
  'LINE',
  'TEXT',
  'TSPAN',
  'MARKER',
]);
const SVG_TEXT_TAGS = new Set(['TEXT', 'TSPAN']);

function inlineSvgComputedStyles(element: Element): string | null {
  const raw = (element as Element & { outerHTML?: unknown }).outerHTML;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  if (
    typeof window === 'undefined' ||
    typeof window.getComputedStyle !== 'function' ||
    typeof element.cloneNode !== 'function' ||
    typeof element.querySelectorAll !== 'function'
  ) {
    return raw;
  }
  try {
    const clone = element.cloneNode(true) as Element;
    if (!clone.getAttribute?.('xmlns')) {
      clone.setAttribute?.('xmlns', 'http://www.w3.org/2000/svg');
    }
    const rect =
      typeof (element as Element & { getBoundingClientRect?: () => { width: number; height: number } })
        .getBoundingClientRect === 'function'
        ? (element as Element & { getBoundingClientRect: () => { width: number; height: number } }).getBoundingClientRect()
        : null;
    if (rect && rect.width > 0 && rect.height > 0) {
      const widthAttr = clone.getAttribute?.('width') ?? '';
      const heightAttr = clone.getAttribute?.('height') ?? '';
      if (!widthAttr || widthAttr.includes('%')) clone.setAttribute?.('width', String(Math.round(rect.width)));
      if (!heightAttr || heightAttr.includes('%')) clone.setAttribute?.('height', String(Math.round(rect.height)));
    }

    const origNodes = [element, ...Array.from(element.querySelectorAll('*'))];
    const cloneNodes = [clone, ...Array.from(clone.querySelectorAll('*'))];
    const count = Math.min(origNodes.length, cloneNodes.length);

    for (let index = 0; index < count; index += 1) {
      const orig = origNodes[index];
      const copy = cloneNodes[index];
      const tag = tagName(orig);
      const cs = window.getComputedStyle(orig);
      if (!cs) continue;

      if (SVG_STYLE_TAGS.has(tag)) {
        const inlineStyle = copy.getAttribute?.('style');
        if (inlineStyle && /var\s*\(/i.test(inlineStyle)) {
          copy.removeAttribute?.('style');
        }
        copy.removeAttribute?.('class');

        if (cs.fill) copy.setAttribute?.('fill', cs.fill);
        if (cs.stroke) copy.setAttribute?.('stroke', cs.stroke);
        if (cs.stroke && cs.stroke !== 'none') {
          if (cs.strokeWidth) copy.setAttribute?.('stroke-width', cs.strokeWidth);
          if (cs.strokeDasharray && cs.strokeDasharray !== 'none') {
            copy.setAttribute?.('stroke-dasharray', cs.strokeDasharray);
          }
          if (cs.strokeLinecap && cs.strokeLinecap !== 'butt') {
            copy.setAttribute?.('stroke-linecap', cs.strokeLinecap);
          }
          if (cs.strokeLinejoin && cs.strokeLinejoin !== 'miter') {
            copy.setAttribute?.('stroke-linejoin', cs.strokeLinejoin);
          }
        }
        if (cs.fillOpacity && cs.fillOpacity !== '1') copy.setAttribute?.('fill-opacity', cs.fillOpacity);
        if (cs.strokeOpacity && cs.strokeOpacity !== '1') copy.setAttribute?.('stroke-opacity', cs.strokeOpacity);
        if (cs.opacity && cs.opacity !== '1') copy.setAttribute?.('opacity', cs.opacity);

        if (SVG_TEXT_TAGS.has(tag)) {
          if (cs.fontSize) copy.setAttribute?.('font-size', cs.fontSize);
          if (cs.fontFamily) copy.setAttribute?.('font-family', cs.fontFamily);
          if (cs.fontWeight && cs.fontWeight !== '400' && cs.fontWeight !== 'normal') {
            copy.setAttribute?.('font-weight', cs.fontWeight);
          }
          const textAnchor = cs.getPropertyValue?.('text-anchor');
          if (textAnchor) copy.setAttribute?.('text-anchor', textAnchor);
          const dominantBaseline = cs.getPropertyValue?.('dominant-baseline');
          if (dominantBaseline && dominantBaseline !== 'auto') {
            copy.setAttribute?.('dominant-baseline', dominantBaseline);
          }
        }
      } else if (orig.closest?.('foreignObject')) {
        const styleParts: string[] = [];
        if (cs.color) styleParts.push(`color:${cs.color}`);
        if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') {
          styleParts.push(`background-color:${cs.backgroundColor}`);
        }
        if (cs.fontSize) styleParts.push(`font-size:${cs.fontSize}`);
        if (cs.fontFamily) styleParts.push(`font-family:${cs.fontFamily}`);
        if (cs.fontWeight) styleParts.push(`font-weight:${cs.fontWeight}`);
        if (cs.textAlign) styleParts.push(`text-align:${cs.textAlign}`);
        if (cs.borderRadius && cs.borderRadius !== '0px') styleParts.push(`border-radius:${cs.borderRadius}`);
        if (styleParts.length > 0) {
          copy.setAttribute?.('style', styleParts.join(';'));
        }
      }
    }
    const serialized = (clone as Element & { outerHTML?: unknown }).outerHTML;
    return typeof serialized === 'string' && serialized.trim() ? serialized : raw;
  } catch {
    return raw;
  }
}

function serializeSvgDiagram(element: Element, context: SerializationContext): string {
  const summary = svgTextSummary(element);
  if (!summary) return '';
  const fallback = `[SVG diagram: ${summary}]`;
  if (context.diagrams.length >= MAX_CAPTURED_DIAGRAMS) return fallback;
  const svg = inlineSvgComputedStyles(element);
  if (typeof svg !== 'string' || !svg.trim() || svg.length > MAX_CAPTURED_SVG_LENGTH) return fallback;
  const id = `diagram-${context.diagrams.length + 1}`;
  context.diagrams.push({ id, svg, summary });
  return svgDiagramMarker(id, summary);
}

const MIN_CAPTURED_IMAGE_DIMENSION = 120;
const MAX_CAPTURED_IMAGE_CANVAS_DIM = 1280;
const encodedImageCache = new WeakMap<Element, { src: string; width: number; height: number; encoded: string | null }>();

function imageElementDimensions(element: Element): { width: number; height: number } {
  const img = element as Element & {
    naturalWidth?: unknown;
    naturalHeight?: unknown;
    width?: unknown;
    height?: unknown;
    getBoundingClientRect?: () => { width: number; height: number };
  };
  const naturalW = typeof img.naturalWidth === 'number' && Number.isFinite(img.naturalWidth) ? img.naturalWidth : 0;
  const naturalH = typeof img.naturalHeight === 'number' && Number.isFinite(img.naturalHeight) ? img.naturalHeight : 0;
  if (naturalW > 0 && naturalH > 0) return { width: naturalW, height: naturalH };
  const rect = typeof img.getBoundingClientRect === 'function' ? img.getBoundingClientRect() : null;
  if (rect && rect.width > 0 && rect.height > 0) return { width: rect.width, height: rect.height };
  const attrW = typeof img.width === 'number' ? img.width : Number(attribute(element, 'width') ?? 0);
  const attrH = typeof img.height === 'number' ? img.height : Number(attribute(element, 'height') ?? 0);
  return {
    width: Number.isFinite(attrW) && attrW > 0 ? attrW : 0,
    height: Number.isFinite(attrH) && attrH > 0 ? attrH : 0,
  };
}

function encodeImageViaCanvas(element: Element, width: number, height: number): string | null {
  const doc = (element as Element & { ownerDocument?: Document | null }).ownerDocument ?? (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.createElement !== 'function') return null;
  const img = element as Element & { complete?: unknown; naturalWidth?: unknown; naturalHeight?: unknown };
  if (img.complete === false || typeof img.naturalWidth !== 'number' || img.naturalWidth <= 0) return null;
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: MAX_CAPTURED_IMAGE_CANVAS_DIM, quality: 0.85 },
    { maxDim: 960, quality: 0.7 },
  ];
  for (const { maxDim, quality } of attempts) {
    try {
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));
      const canvas = doc.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext?.('2d');
      if (!ctx) return null;
      ctx.drawImage(element as CanvasImageSource, 0, 0, targetWidth, targetHeight);
      const webp = canvas.toDataURL('image/webp', quality);
      if (isSafeCapturedImageSrc(webp) && webp.length <= MAX_CAPTURED_IMAGE_SRC_LENGTH) return webp;
      const png = canvas.toDataURL('image/png');
      if (isSafeCapturedImageSrc(png) && png.length <= MAX_CAPTURED_IMAGE_SRC_LENGTH) return png;
    } catch {
      return null;
    }
  }
  return null;
}

function serializeImageDiagram(element: Element, context: SerializationContext): string {
  if (attribute(element, 'role') === 'presentation') return '';
  const { width, height } = imageElementDimensions(element);
  if (width < MIN_CAPTURED_IMAGE_DIMENSION || height < MIN_CAPTURED_IMAGE_DIMENSION) return '';
  if (context.diagrams.length >= MAX_CAPTURED_DIAGRAMS) return '';

  const img = element as Element & { currentSrc?: unknown; src?: unknown; alt?: unknown };
  const rawSrc = (
    (typeof img.currentSrc === 'string' && img.currentSrc.trim()) ||
    (typeof img.src === 'string' && img.src.trim()) ||
    attribute(element, 'src') ||
    ''
  ).trim();
  const rawAlt = (typeof img.alt === 'string' ? img.alt : attribute(element, 'alt') ?? '').trim();
  const summary = normalizeText(rawAlt).trim().slice(0, MAX_DIAGRAM_SUMMARY_LENGTH);

  let imageSrc: string | null = null;
  if (/^data:image\//i.test(rawSrc) && isSafeCapturedImageSrc(rawSrc)) {
    imageSrc = rawSrc;
  } else {
    const cached = encodedImageCache.get(element);
    if (cached && cached.src === rawSrc && cached.width === width && cached.height === height) {
      imageSrc = cached.encoded;
    } else {
      const encoded = encodeImageViaCanvas(element, width, height);
      imageSrc = encoded ?? (isSafeCapturedImageSrc(rawSrc) ? rawSrc : null);
      if (typeof WeakMap !== 'undefined' && element && typeof element === 'object') {
        encodedImageCache.set(element, { src: rawSrc, width, height, encoded: imageSrc });
      }
    }
  }
  if (!imageSrc) return '';

  const id = `diagram-${context.diagrams.length + 1}`;
  context.diagrams.push({ id, imageSrc, summary });
  return imageDiagramMarker(id, summary);
}

function svgTextSummary(root: Element): string {
  const labels: string[] = [];
  const seen = new Set<string>();
  const visit = (node: Node) => {
    if (node.nodeType === TEXT_NODE) {
      const label = normalizeText(node.textContent ?? '').trim();
      if (label && !seen.has(label)) {
        seen.add(label);
        labels.push(label);
      }
      return;
    }
    if (node.nodeType !== ELEMENT_NODE) return;
    const element = node as Element;
    if (typeof element.tagName !== 'string' || ['SCRIPT', 'STYLE'].includes(tagName(element))) return;
    for (const child of Array.from(element.childNodes ?? [])) visit(child);
  };
  visit(root);
  return labels.join(' · ').slice(0, MAX_DIAGRAM_SUMMARY_LENGTH);
}

// KaTeX and MathJax can mark a math root or its rendered glyphs aria-hidden, so the generic
// aria-hidden drop would erase a whole formula and leave "約 / 分鐘". Rebuild it from the MathML
// <annotation> that carries the original TeX, and fall back to the rendered glyphs when the markup
// has no MathML.
function isMathRoot(element: Element, tag: string): boolean {
  if (tag === 'MATH' || tag === 'MJX-CONTAINER') return true;
  const classes = classList(element);
  return classes.includes('katex') || classes.includes('katex-display');
}

function mathText(element: Element, tag: string): string {
  const tex = texAnnotation(element)?.trim();
  if (tex) {
    const display =
      classList(element).includes('katex-display') ||
      (tag === 'MJX-CONTAINER' && attribute(element, 'display') === 'true') ||
      (tag === 'MATH' && attribute(element, 'display') === 'block');
    return display ? block('$$' + tex + '$$') : '$' + tex + '$';
  }
  // notes: without a TeX source we keep the rendered characters, which doubles a formula that
  //        ships MathML and glyphs side by side. Narrow to the MathML subtree if that turns up.
  return normalizeText(element.textContent ?? '').trim();
}

function texAnnotation(element: Element): string | null {
  if (tagName(element) === 'ANNOTATION' && attribute(element, 'encoding') === 'application/x-tex') {
    return element.textContent ?? '';
  }
  for (const child of directChildElements(element)) {
    const found = texAnnotation(child);
    if (found !== null) return found;
  }
  return null;
}

function classList(element: Element): string[] {
  return (attribute(element, 'class') ?? '').split(' ');
}

function serializeChildren(element: Element, context: SerializationContext): string {
  let output = '';
  for (const child of Array.from(element.childNodes ?? [])) output += serializeNode(child, context);
  return output;
}

function serializeBlockquote(element: Element, context: SerializationContext): string {
  const content = normalizeDocument(serializeChildren(element, context));
  if (!content) return '';
  return content
    .split('\n')
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n');
}

function serializeList(element: Element, ordered: boolean, context: SerializationContext, depth: number): string {
  const items = directChildElements(element).filter((child) => tagName(child) === 'LI');
  return items
    .map((item, index) => serializeListItem(item, ordered ? `${index + 1}.` : '-', context, depth))
    .filter(Boolean)
    .join('\n');
}

function serializeListItem(item: Element, marker: string, context: SerializationContext, depth: number): string {
  let content = '';
  const nested: string[] = [];
  for (const child of Array.from(item.childNodes ?? [])) {
    if (child.nodeType === ELEMENT_NODE) {
      const childElement = child as Element;
      const childTag = tagName(childElement);
      if (childTag === 'UL' || childTag === 'OL') {
        const nestedList = serializeList(childElement, childTag === 'OL', context, depth + 1);
        if (nestedList) nested.push(nestedList);
        continue;
      }
    }
    content += serializeNode(child, context);
  }

  const indent = '  '.repeat(depth);
  const continuationIndent = `${indent}${' '.repeat(marker.length + 1)}`;
  const lines = normalizeDocument(content).split('\n').filter((line, index, all) => line || (index > 0 && index < all.length - 1));
  const first = lines.shift() ?? '';
  const output = [`${indent}${marker}${first ? ` ${first}` : ''}`];
  output.push(...lines.map((line) => `${continuationIndent}${line}`));
  output.push(...nested);
  return output.join('\n');
}

function tableToMarkdown(table: Element): string {
  const rows = tableRows(table)
    .map((row) => directChildElements(row).filter((cell) => ['TH', 'TD'].includes(tagName(cell))).map(tableCellText))
    .filter((row) => row.length > 0);
  if (rows.length === 0) return '';

  const width = Math.max(...rows.map((row) => row.length));
  const normalizedRows = rows.map((row) => [...row, ...Array.from({ length: width - row.length }, () => '')]);
  const line = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
  const [header, ...body] = normalizedRows;
  return [line(header), line(Array.from({ length: width }, () => '---')), ...body.map(line)].join('\n');
}

function tableRows(table: Element): Element[] {
  const rows: Element[] = [];
  const visit = (container: Element) => {
    for (const child of directChildElements(container)) {
      const tag = tagName(child);
      if (tag === 'TR') rows.push(child);
      else if (TABLE_SECTION_TAGS.has(tag)) visit(child);
    }
  };
  visit(table);
  return rows;
}

function tableCellText(cell: Element): string {
  const text = serializeTableCellChildren(cell).replace(/\s+/g, ' ').trim();
  return text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
}

function serializeTableCellChildren(element: Element): string {
  let output = '';
  for (const child of Array.from(element.childNodes ?? [])) {
    if (child.nodeType === TEXT_NODE) {
      output += child.textContent ?? '';
      continue;
    }
    const childElement = child as Element;
    if (child.nodeType !== ELEMENT_NODE || typeof childElement.tagName !== 'string') continue;
    const tag = tagName(childElement);
    if (OMITTED_TAGS.has(tag)) continue;
    if (tag === 'BR') output += ' ';
    else output += ` ${serializeTableCellChildren(childElement)} `;
  }
  return output;
}

function protectCodeBlock(element: Element, context: SerializationContext): string {
  const codeElement = firstDescendantByTag(element, 'CODE');
  const code = preformattedText(codeElement ?? element).replace(/\r\n?/g, '\n');
  const language = codeLanguage(codeElement ?? element);
  const longestFence = Math.max(0, ...Array.from(code.matchAll(/`+/g), (match) => match[0].length));
  const fence = '`'.repeat(Math.max(3, longestFence + 1));
  const blockText = `${fence}${language ? language : ''}\n${code}${code.endsWith('\n') ? '' : '\n'}${fence}`;
  const index = context.protectedBlocks.push(blockText) - 1;
  return protectedToken(index);
}

// A highlighter that gives every code line its own element leaves no newline character behind,
// so textContent runs the whole block together while each line keeps its indentation. innerText
// follows the rendered layout and restores those line breaks. It is absent outside a rendered
// document, and a single-line block needs no repair, so textContent stays the fallback.
function preformattedText(element: Element): string {
  const raw = element.textContent ?? '';
  const rendered = (element as { innerText?: unknown }).innerText;
  if (typeof rendered !== 'string' || !rendered.includes('\n')) return raw;
  return raw.trim().includes('\n') ? raw : rendered;
}

function inlineCode(value: string): string {
  const code = value.replace(/\s*\n\s*/g, ' ');
  if (!code) return '';
  const longestFence = Math.max(0, ...Array.from(code.matchAll(/`+/g), (match) => match[0].length));
  const fence = '`'.repeat(Math.max(1, longestFence + 1));
  const needsPadding = /^\s|\s$|^`|`$/.test(code);
  return `${fence}${needsPadding ? ' ' : ''}${code}${needsPadding ? ' ' : ''}${fence}`;
}

function serializeLink(element: Element, content: string): string {
  const label = normalizeText(element.textContent ?? content).trim();
  const href = safeHttpUrl(attribute(element, 'href'));
  if (!label) return href ?? '';
  if (!href || label === href) return label;
  const escapedLabel = label.replace(/(\\|\[|\])/g, '\\$1');
  const escapedHref = href.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20');
  return `[${escapedLabel}](${escapedHref})`;
}

function safeHttpUrl(value: string | undefined): string | undefined {
  if (!value || Array.from(value).some((character) => character.charCodeAt(0) <= 31)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function codeLanguage(element: Element): string {
  const className = attribute(element, 'class') ?? '';
  const classMatch = className.match(/(?:^|\s)language-([\w+-]+)/i);
  const candidate = classMatch?.[1] ?? attribute(element, 'data-language') ?? '';
  return /^[\w+-]+$/.test(candidate) ? candidate : '';
}

function firstDescendantByTag(element: Element, wantedTag: string): Element | undefined {
  for (const child of directChildElements(element)) {
    if (tagName(child) === wantedTag) return child;
    const descendant = firstDescendantByTag(child, wantedTag);
    if (descendant) return descendant;
  }
  return undefined;
}

function directChildElements(element: Element): Element[] {
  return Array.from(element.childNodes ?? []).filter(
    (child): child is Element => child.nodeType === ELEMENT_NODE && typeof (child as Element).tagName === 'string',
  );
}

function wrapInline(content: string, marker: string): string {
  const leading = content.match(/^\s*/)?.[0] ?? '';
  const trailing = content.match(/\s*$/)?.[0] ?? '';
  const core = content.slice(leading.length, content.length - trailing.length);
  return core ? `${leading}${marker}${core}${marker}${trailing}` : content;
}

function block(content: string): string {
  const normalized = content.replace(/^\n+|\n+$/g, '');
  return normalized ? `\n\n${normalized}\n\n` : '';
}

function normalizeText(value: string): string {
  return value.replace(/[\t\r\n ]+/g, ' ');
}

const ATTACHMENT_CITATION_LINE_RE =
  /^(?:(?:粘贴的文本|貼上的文字|Pasted\s+text)\s*(?:\(\d+\))?\s*(?:\([^)]+\))?|(?:discussion-history|prompt-context)(?:\s*\(\d+\))?)\.txt$/i;

function serializeDefinitionList(element: Element, context: SerializationContext): string {
  const items: string[] = [];
  let pendingTerm: string | null = null;
  for (const child of directChildElements(element)) {
    const childTag = tagName(child);
    if (childTag === 'DT') {
      if (pendingTerm) items.push(`- **${pendingTerm}**`);
      pendingTerm = serializeChildren(child, context).replace(/\s+/g, ' ').trim();
    } else if (childTag === 'DD') {
      const desc = serializeChildren(child, context).replace(/\s+/g, ' ').trim();
      if (pendingTerm && desc) {
        items.push(`- **${pendingTerm}**：${desc}`);
        pendingTerm = null;
      } else if (desc) {
        items.push(`- ${desc}`);
      }
    } else {
      const text = serializeNode(child, context).trim();
      if (text) items.push(text);
    }
  }
  if (pendingTerm) items.push(`- **${pendingTerm}**`);
  return items.join('\n');
}

function normalizeDocument(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !ATTACHMENT_CITATION_LINE_RE.test(line.trim()))
    .map((line) => (line.trim() ? line.replace(/[\t ]+$/g, '') : ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function attribute(element: Element, name: string): string | undefined {
  try {
    return element.getAttribute?.(name) ?? undefined;
  } catch {
    return undefined;
  }
}

function tagName(element: Element): string {
  return element.tagName.toUpperCase();
}

function protectedToken(index: number): string {
  return `\uE000MAC_PRE_${index}\uE001`;
}
