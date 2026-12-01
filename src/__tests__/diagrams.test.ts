import { describe, expect, it } from 'vitest';
import {
  MAX_CAPTURED_SVG_LENGTH,
  normalizeCapturedDiagrams,
  parseSvgDiagramMarker,
  svgDiagramMarker,
} from '../../shared/diagrams';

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
});
