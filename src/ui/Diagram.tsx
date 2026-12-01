import { useEffect, useState } from 'react';
import { isSafeCapturedImageSrc, type CapturedDiagram } from '../../shared/diagrams';
import { sanitizeSvg } from './svgSanitizer';

let mermaidLoader: Promise<typeof import('mermaid').default> | undefined;
let nextMermaidId = 0;

function loadMermaid(): Promise<typeof import('mermaid').default> {
  mermaidLoader ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'neutral',
      flowchart: { htmlLabels: false },
    });
    return mermaid;
  });
  return mermaidLoader;
}

export function MermaidDiagram({ source }: { source: string }) {
  const [rendered, setRendered] = useState<{ source: string; svg: string } | undefined>();

  useEffect(() => {
    let active = true;
    const id = `mac-mermaid-${nextMermaidId++}`;
    void loadMermaid()
      .then((mermaid) => mermaid.render(id, source))
      .then(({ svg }) => {
        const sanitized = sanitizeSvg(svg);
        if (active && sanitized) setRendered({ source, svg: sanitized });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [source]);

  if (rendered?.source === source) {
    return <SvgImage svg={rendered.svg} summary="Mermaid diagram" />;
  }
  return (
    <pre className="my-3 overflow-x-auto whitespace-pre rounded-md bg-zinc-100 p-3 text-sm leading-relaxed dark:bg-zinc-900">
      <code className="font-mono">{source}</code>
    </pre>
  );
}

export function CapturedSvgDiagram({ diagram }: { diagram: CapturedDiagram }) {
  if (diagram.imageSrc && isSafeCapturedImageSrc(diagram.imageSrc)) {
    return (
      <figure className="my-3 overflow-x-auto rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-800">
        <img
          className="h-auto max-w-full rounded"
          src={diagram.imageSrc}
          alt={diagram.summary || 'Generated image'}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </figure>
    );
  }
  if (diagram.svg) {
    return <SvgImage svg={diagram.svg} summary={diagram.summary || 'SVG diagram'} />;
  }
  return <p className="my-3 text-sm text-zinc-500">[{diagram.summary || 'Diagram'}]</p>;
}

function SvgImage({ svg, summary }: { svg: string; summary: string }) {
  const sanitized = sanitizeSvg(svg);
  if (!sanitized) return <p className="my-3 text-sm text-zinc-500">[{summary}]</p>;
  return (
    <figure className="my-3 overflow-x-auto rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-800">
      <img
        className="h-auto max-w-full"
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitized)}`}
        alt={summary}
      />
    </figure>
  );
}

