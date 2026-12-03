import { describe, expect, it } from 'vitest';
import { finalResponseText, serializeResponse, serializeResponseText } from '../../injected/responseSerializer';
import { isGeminiTransientRefusal } from '../workflow/providerResponse';

interface FakeNode {
  nodeType: number;
  tagName?: string;
  childNodes?: FakeNode[];
  attributes?: Record<string, string>;
  readonly textContent: string;
  getAttribute?: (name: string) => string | null;
}

function text(content: string): FakeNode {
  return { nodeType: 3, textContent: content };
}

function element(tag: string, children: FakeNode[] = [], attributes: Record<string, string> = {}): FakeNode {
  return {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    childNodes: children,
    attributes,
    get textContent() {
      return children.map((child) => child.textContent).join('');
    },
    getAttribute(name) {
      return attributes[name] ?? null;
    },
  };
}

const serialize = (node: FakeNode) => serializeResponseText(node as unknown as Element);

describe('serializeResponseText', () => {
  it('keeps block boundaries and converts semantic inline markup', () => {
    const root = element('div', [
      element('h2', [text('Result')]),
      element('p', [text('First '), element('strong', [text('important')]), text(' line.')]),
      element('p', [text('Second'), element('br'), text('line with '), element('em', [text('emphasis')])]),
      element('a', [text('Source')], { href: 'https://example.com/docs' }),
    ]);

    expect(serialize(root)).toBe(
      '## Result\n\nFirst **important** line.\n\nSecond\nline with *emphasis*\n\n[Source](https://example.com/docs)',
    );
  });

  it('keeps ordered, unordered, and nested list structure', () => {
    const root = element('ul', [
      element('li', [text('one')]),
      element('li', [text('two'), element('ol', [element('li', [text('nested')])])]),
    ]);

    expect(serialize(root)).toBe('- one\n- two\n  1. nested');
  });

  it('converts only direct table rows and cells, escaping pipes without duplicating nested rows', () => {
    const nested = element('table', [element('tbody', [element('tr', [element('td', [text('inner|value')])])])]);
    const root = element('table', [
      element('thead', [element('tr', [element('th', [text('Name')]), element('th', [text('Value')])])]),
      element('tbody', [element('tr', [element('td', [text('outer')]), element('td', [text('cell '), nested])])]),
    ]);

    const serialized = serialize(root);
    expect(serialized).toBe('| Name | Value |\n| --- | --- |\n| outer | cell inner\\|value |');
    expect(serialized.split('\n')).toHaveLength(3);
  });

  it('converts tables whose rows are direct children of <table>', () => {
    const root = element('table', [
      element('tr', [element('th', [text('Name')]), element('th', [text('Value')])]),
      element('tr', [element('td', [text('a')]), element('td', [text('b')])]),
    ]);

    expect(serialize(root)).toBe('| Name | Value |\n| --- | --- |\n| a | b |');
  });

  it('uses fenced code while preserving indentation on the very first preformatted line', () => {
    const root = element('pre', [
      element('code', [text('    firstLine()\n  secondLine()')], { class: 'language-ts' }),
    ]);

    expect(serialize(root)).toBe('```ts\n    firstLine()\n  secondLine()\n```');
  });

  it('fences bare <pre> blocks that have no inner <code>', () => {
    const root = element('pre', [text('if x:\n    y()')]);

    expect(serialize(root)).toBe('```\nif x:\n    y()\n```');
  });

  it('recovers code-block line breaks from the rendered layout when the markup has none', () => {
    // A highlighter that wraps every line in its own element leaves no newline character in the
    // markup. textContent then joins the lines into one run-on string that still carries their
    // indentation, which flattens an ASCII diagram into a single unreadable line in the export.
    const lines = ['PostgreSQL', '├── users', '└── memories'];
    const code = Object.assign(
      element('code', lines.map((line) => element('span', [text(line)]))),
      { innerText: lines.join('\n') },
    );

    expect(serialize(element('pre', [code]))).toBe('```\nPostgreSQL\n├── users\n└── memories\n```');
  });

  it('ignores incidental outer whitespace when checking line-wrapped code markup', () => {
    const lines = ['PostgreSQL', '├── users', '└── memories'];
    const code = Object.assign(
      element('code', [
        text('\n  '),
        ...lines.map((line) => element('span', [text(line)])),
        text('  \n'),
      ]),
      { innerText: lines.join('\n') },
    );

    expect(serialize(element('pre', [code]))).toBe('```\nPostgreSQL\n├── users\n└── memories\n```');
  });

  it('keeps the literal markup when the code block already carries its own newlines', () => {
    // innerText reports what the layout shows, which can drop leading indentation. Markup that
    // already has the line breaks is the more faithful source, so it wins.
    const code = Object.assign(element('code', [text('first()\n    second()')]), {
      innerText: 'first()\nsecond()',
    });

    expect(serialize(element('pre', [code]))).toBe('```\nfirst()\n    second()\n```');
  });

  it('restores code blocks verbatim when they contain String.replace substitution patterns', () => {
    // $&, $' and $` are special inside a replacement string and rewrite the block with the
    // placeholder or the surrounding text. The result still looks like valid code, and it is
    // forwarded verbatim to the next AI in the workflow.
    const code = 'echo "$&" && echo \'$`\' && echo "$\'" && echo "100$$"';
    const root = element('div', [
      element('p', [text('Run this:')]),
      element('pre', [element('code', [text(code)])]),
    ]);

    expect(serialize(root)).toBe(`Run this:\n\n\`\`\`\n${code}\n\`\`\``);
  });

  it('keeps Mermaid source in the text without creating an SVG fallback', () => {
    const source = 'flowchart LR\n  A[Start] --> B[Finish]';
    const root = element('pre', [element('code', [text(source)], { class: 'language-mermaid' })]);

    expect(serializeResponse(root as unknown as Element)).toEqual({
      text: `\`\`\`mermaid\n${source}\n\`\`\``,
      diagrams: [],
    });
  });

  it('captures rendered SVG separately and forwards only its text summary', () => {
    const svg = Object.assign(
      element('svg', [
        element('title', [text('Deployment flow')]),
        element('text', [text('API')]),
        element('text', [text('Database')]),
      ]),
      { outerHTML: '<svg><title>Deployment flow</title><text>API</text><text>Database</text></svg>' },
    );
    const result = serializeResponse(
      element('div', [element('p', [text('Before')]), svg, element('p', [text('After')])]) as unknown as Element,
    );

    expect(result.text).toBe('Before\n\n[SVG diagram diagram-1: Deployment flow · API · Database]\n\nAfter');
    expect(result.text).not.toContain('<svg');
    expect(result.diagrams).toEqual([
      {
        id: 'diagram-1',
        svg: '<svg><title>Deployment flow</title><text>API</text><text>Database</text></svg>',
        summary: 'Deployment flow · API · Database',
      },
    ]);
  });

  it('ignores textless decorative SVG elements', () => {
    const icon = Object.assign(element('svg', [element('path')]), { outerHTML: '<svg><path /></svg>' });
    expect(serializeResponse(icon as unknown as Element)).toEqual({ text: '', diagrams: [] });
  });

  it('captures large raster images separately and ignores small avatars/icons', () => {
    const dataSrc = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    const largeImg = Object.assign(
      element('img', [], { src: dataSrc, alt: '三条技术路线对比图' }),
      { naturalWidth: 800, naturalHeight: 600, src: dataSrc, alt: '三条技术路线对比图' },
    );
    const tinyIcon = Object.assign(
      element('img', [], { src: 'https://example.com/favicon.png', alt: 'icon' }),
      { naturalWidth: 24, naturalHeight: 24, src: 'https://example.com/favicon.png', alt: 'icon' },
    );
    const result = serializeResponse(
      element('div', [element('p', [text('前文')]), tinyIcon, largeImg, element('p', [text('后文')])]) as unknown as Element,
    );

    expect(result.text).toBe('前文\n\n[Image diagram-1: 三条技术路线对比图]\n\n后文');
    expect(result.diagrams).toEqual([
      {
        id: 'diagram-1',
        imageSrc: dataSrc,
        summary: '三条技术路线对比图',
      },
    ]);
  });

  it('keeps rendered math instead of dropping the aria-hidden formula', () => {
    const katex = (tex: string, glyphs: string) =>
      element('span', [
        element('span', [
          element('math', [
            element('semantics', [
              element('mrow', [text(glyphs)]),
              element('annotation', [text(tex)], { encoding: 'application/x-tex' }),
            ]),
          ]),
        ], { class: 'katex-mathml' }),
        element('span', [text(glyphs)], { class: 'katex-html', 'aria-hidden': 'true' }),
      ], { class: 'katex', 'aria-hidden': 'true' });

    const root = element('p', [
      text('約 '),
      katex('\\$0.003', '$0.003'),
      text(' / 分鐘'),
    ]);
    const noSource = element('p', [
      text('約 '),
      element('span', [element('span', [text('$0.18')], { class: 'katex-html', 'aria-hidden': 'true' })], { class: 'katex' }),
      text(' / 小時'),
    ]);

    expect(serialize(root)).toBe('約 $\\$0.003$ / 分鐘');
    expect(serialize(noSource)).toBe('約 $0.18 / 小時');
  });

  it('serializes native block MathML as display TeX', () => {
    const formula = element('math', [
      element('semantics', [
        element('mrow', [text('x²')]),
        element('annotation', [text('x^2')], { encoding: 'application/x-tex' }),
      ]),
    ], { display: 'block' });
    const root = element('div', [text('Before'), formula, text('After')]);

    expect(serialize(root)).toBe('Before\n\n$$x^2$$\n\nAfter');
  });

  it('ignores non-elements safely and falls back when childNodes is unavailable', () => {
    const root = element('div', [
      { nodeType: 8, textContent: 'hidden comment' },
      element('span', [text('decorative')], { 'aria-hidden': 'true' }),
      element('span', [text('visible')]),
      element('button', [text('Copy')]),
    ]);
    const bare = { nodeType: 1, tagName: 'DIV', textContent: ' native answer ' };

    expect(serialize(root)).toBe('visible');
    expect(serializeResponseText(bare as unknown as Element)).toBe('native answer');
  });

  it('serializes definition lists compactly and strips standalone attachment citation pills', () => {
    const root = element('div', [
      element('p', [text('粘贴的文本 (1)(20261202-040657).txt')]),
      element('p', [text('discussion-history.txt')]),
      element('dl', [
        element('dt', [text('主推')]),
        element('dd', [text('感知翻译站 2.0')]),
        element('dt', [text('增值')]),
        element('dd', [text('跨模态责任存证')]),
      ]),
      element('p', [text('请查看 discussion-history.txt 中的背景资料。')]),
    ]);

    expect(serialize(root)).toBe(
      '- **主推**：感知翻译站 2.0\n- **增值**：跨模态责任存证\n\n请查看 discussion-history.txt 中的背景资料。',
    );
  });
});

describe('isGeminiTransientRefusal', () => {
  it('recognizes simplified and traditional Chinese canned refusals for Gemini only', () => {
    expect(isGeminiTransientRefusal('gemini', '身为一个语言模型，我没办法提供这方面的帮助。')).toBe(true);
    expect(isGeminiTransientRefusal('gemini', '身為一個語言模型，我沒辦法提供這方面的幫助。')).toBe(true);
    expect(isGeminiTransientRefusal('gemini', '我只是一个文本 AI，在这方面没法帮到你。')).toBe(true);
    expect(isGeminiTransientRefusal('chatgpt', '身为一个语言模型，我没办法提供这方面的帮助。')).toBe(false);
    expect(isGeminiTransientRefusal('gemini', '这是一个正常的长回答，不是拒答。')).toBe(false);
  });
});

describe('finalResponseText', () => {
  it('uses the finish-time DOM read as authoritative and falls back only when it is absent', () => {
    expect(finalResponseText('opening line', 'opening line and the rest')).toBe('opening line and the rest');
    expect(finalResponseText('a longer streamed draft', 'short final answer')).toBe('short final answer');
    expect(finalResponseText('same length A', 'same length B')).toBe('same length B');
    expect(finalResponseText('the cached answer', null)).toBe('the cached answer');
  });
});
