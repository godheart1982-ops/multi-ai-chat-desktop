import { describe, expect, it } from 'vitest';
import {
  imageDiagramMarker,
  isSafeCapturedImageSrc,
  MAX_CAPTURED_SVG_LENGTH,
  normalizeCapturedDiagrams,
  parseDiagramMarker,
  parseSvgDiagramMarker,
  svgDiagramMarker,
} from '../../shared/diagrams';
import { buildMarkdown } from '../ui/exportMarkdown';

describe('captured diagrams', () => {
  it('round-trips diagram markers and rejects ambiguous input', () => {
    expect(parseSvgDiagramMarker(svgDiagramMarker('diagram-2', 'API · Database'))).toBe('diagram-2');
    expect(parseSvgDiagramMarker(svgDiagramMarker('diagram-2', ''))).toBe('diagram-2');
    expect(parseSvgDiagramMarker('[SVG diagram other-id: API]')).toBeUndefined();
    expect(parseSvgDiagramMarker('prefix [SVG diagram diagram-2: API]')).toBeUndefined();
  });

  it('normalizes untrusted diagram metadata and enforces size and count limits', () => {
    const valid = { id: 'diagram-1', svg: '<svg><text>API</text></svg>', summary: '  API\n diagram  ' };
    expect(normalizeCapturedDiagrams([valid, valid, null, { id: 'diagram-2', svg: 'x'.repeat(MAX_CAPTURED_SVG_LENGTH + 1) }])).toEqual([
      { id: 'diagram-1', svg: '<svg><text>API</text></svg>', summary: 'API diagram' },
    ]);
    expect(normalizeCapturedDiagrams('not an array')).toEqual([]);
  });

  it('normalizes safe raster image diagrams and exports them inline in Markdown', () => {
    const marker = imageDiagramMarker('diagram-1', '架构流程图');
    expect(parseDiagramMarker(marker)).toBe('diagram-1');
    const dataSrc = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    expect(isSafeCapturedImageSrc(dataSrc)).toBe(true);
    expect(isSafeCapturedImageSrc('https://files.oaiusercontent.com/chart.png')).toBe(true);
    expect(isSafeCapturedImageSrc('javascript:alert(1)')).toBe(false);
    expect(isSafeCapturedImageSrc('http://example.com/a.png')).toBe(false);
    expect(isSafeCapturedImageSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);

    const normalized = normalizeCapturedDiagrams([
      { id: 'diagram-1', imageSrc: dataSrc, summary: '架构流程图' },
      { id: 'diagram-2', imageSrc: 'javascript:alert(1)', summary: 'bad' },
    ]);
    expect(normalized).toEqual([{ id: 'diagram-1', imageSrc: dataSrc, summary: '架构流程图' }]);

    const md = buildMarkdown(
      [{ role: 'ai', provider: 'chatgpt', content: `前文\n\n${marker}\n\n后文`, diagrams: normalized }],
      'free',
      new Date('2026-12-01T00:00:00Z'),
    );
    expect(md.content).toContain(`![架构流程图](${dataSrc})`);
  });
});
