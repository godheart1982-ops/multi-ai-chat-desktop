import { AI_PROVIDERS, CHAT_MODES } from '../../shared/constants';
import { isSafeCapturedImageSrc, parseDiagramMarker, type CapturedDiagram } from '../../shared/diagrams';
import type { ChatMode } from '../../shared/types';
import type { ExecutionSnapshot } from '../workflow/snapshot/types';

/** Structural subset of App.tsx's Bubble that export needs. */
export interface ExportMessage {
  role: 'user' | 'ai';
  provider?: string;
  modeRole?: string;
  content: string;
  diagrams?: readonly CapturedDiagram[];
}

export interface ExportProvenance {
  appVersion?: string;
  snapshot?: ExecutionSnapshot;
  preset?: {
    id: string;
    icon: string;
    name: string;
  };
}

export function matchingSnapshotForConversation(
  messages: readonly ExportMessage[],
  snapshot: ExecutionSnapshot | undefined,
): ExecutionSnapshot | undefined {
  if (!snapshot || snapshot.userQuestion.kind !== 'inline') return undefined;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === 'user') return message.content === snapshot.userQuestion.text ? snapshot : undefined;
  }
  return undefined;
}

export function buildMarkdown(
  messages: ExportMessage[],
  mode: ChatMode,
  exportedAt: Date,
  provenance: ExportProvenance = {},
): { title: string; content: string } {
  const modeInfo = provenance.preset ?? CHAT_MODES[mode];
  const title = `Multi-AI Chat — ${modeInfo.icon} ${modeInfo.name}`;
  const lines: string[] = [
    `# ${title}`,
    `> Exported: ${exportedAt.toLocaleString()}`,
    `> Exported (UTC): ${exportedAt.toISOString()}`,
  ];
  if (provenance.appVersion) lines.push(`> App version: ${provenance.appVersion}`);
  if (provenance.snapshot) appendSnapshotProvenance(lines, provenance.snapshot);
  lines.push('', '---', '');
  if (messages.length === 0) {
    return { title, content: lines.join('\n') };
  }

  const annotated = annotateMessagesForToc(messages);
  lines.push('<a id="toc"></a>', '', '## 📑 目录', '');
  lines.push(...buildTocLines(annotated));
  lines.push('', '---', '');

  for (const item of annotated) {
    const { msg } = item;
    for (const anchor of item.anchors) {
      lines.push(`<a id="${anchor}"></a>`);
    }
    if (msg.role === 'user') {
      lines.push('## 👤 User', '');
      lines.push(...msg.content.split('\n').map((line) => `> ${line}`));
    } else {
      const roleLabel = msg.modeRole ? ` (${msg.modeRole})` : '';
      lines.push(`## 🤖 ${item.providerName}${roleLabel}`, '');
      lines.push(contentWithDiagrams(msg));
    }
    lines.push('', '[↑ 返回目录](#toc)', '', '---', '');
  }
  return { title, content: lines.join('\n') };
}

interface AnnotatedExportMessage {
  msg: ExportMessage;
  msgAnchor: string;
  anchors: string[];
  providerName: string;
  userIndex: number;
  roundNumber: number | null;
  roundAnchor: string | null;
  summaryAnchor: string | null;
}

function extractRoundNumber(modeRole?: string): number | null {
  if (!modeRole) return null;
  const zhMatch = /第\s*(\d+)\s*[轮輪]/.exec(modeRole);
  if (zhMatch) return Number.parseInt(zhMatch[1], 10);
  const enMatch = /\bround\s*(\d+)\b/i.exec(modeRole);
  if (enMatch) return Number.parseInt(enMatch[1], 10);
  return null;
}

function isSummaryModeRole(modeRole?: string): boolean {
  if (!modeRole) return false;
  return /最终总结|最終總結|总结|總結|summary/i.test(modeRole);
}

function annotateMessagesForToc(messages: readonly ExportMessage[]): AnnotatedExportMessage[] {
  let userCount = 0;
  let summaryCount = 0;
  const seenRoundKeys = new Set<string>();
  const annotated: AnnotatedExportMessage[] = [];

  for (let index = 0; index < messages.length; index += 1) {
    const msg = messages[index];
    const msgAnchor = `msg-${index + 1}`;
    const anchors: string[] = [];
    const providerName = msg.provider
      ? (AI_PROVIDERS[msg.provider as keyof typeof AI_PROVIDERS]?.name ?? msg.provider)
      : 'AI';

    if (msg.role === 'user') {
      userCount += 1;
      anchors.push(msgAnchor);
      annotated.push({
        msg,
        msgAnchor,
        anchors,
        providerName,
        userIndex: userCount,
        roundNumber: null,
        roundAnchor: null,
        summaryAnchor: null,
      });
      continue;
    }

    const roundNumber = extractRoundNumber(msg.modeRole);
    let roundAnchor: string | null = null;
    if (roundNumber !== null) {
      const roundKey = `${userCount}:${roundNumber}`;
      if (!seenRoundKeys.has(roundKey)) {
        seenRoundKeys.add(roundKey);
        roundAnchor = userCount <= 1 ? `round-${roundNumber}` : `turn-${userCount}-round-${roundNumber}`;
        anchors.push(roundAnchor);
      }
    }

    let summaryAnchor: string | null = null;
    if (roundNumber === null && isSummaryModeRole(msg.modeRole)) {
      summaryCount += 1;
      summaryAnchor = summaryCount === 1 ? 'final-summary' : `final-summary-${summaryCount}`;
      anchors.push(summaryAnchor);
    }

    anchors.push(msgAnchor);
    annotated.push({
      msg,
      msgAnchor,
      anchors,
      providerName,
      userIndex: userCount,
      roundNumber,
      roundAnchor,
      summaryAnchor,
    });
  }

  return annotated;
}

function buildTocLines(annotated: readonly AnnotatedExportMessage[]): string[] {
  const totalUsers = annotated.filter((item) => item.msg.role === 'user').length;
  const toc: string[] = [];
  let index = 0;

  while (index < annotated.length) {
    const item = annotated[index];
    if (item.msg.role === 'user') {
      const label = totalUsers > 1 ? `👤 提问 ${item.userIndex}` : '👤 提问';
      toc.push(`- [${label}](#${item.msgAnchor})`);
      index += 1;
      continue;
    }

    if (item.roundNumber !== null) {
      const roundNum = item.roundNumber;
      const userTurn = item.userIndex;
      const roundAnchor = item.roundAnchor ?? item.msgAnchor;
      const speakers: string[] = [];
      while (
        index < annotated.length &&
        annotated[index].msg.role === 'ai' &&
        annotated[index].roundNumber === roundNum &&
        annotated[index].userIndex === userTurn
      ) {
        const speaker = annotated[index];
        speakers.push(`[${speaker.providerName}](#${speaker.msgAnchor})`);
        index += 1;
      }
      toc.push(`- [第 ${roundNum} 轮](#${roundAnchor})：${speakers.join(' · ')}`);
      continue;
    }

    if (item.summaryAnchor) {
      const roleTitle = item.msg.modeRole?.trim() || '最终总结';
      toc.push(`- [✨ ${roleTitle}（${item.providerName}）](#${item.summaryAnchor})`);
      index += 1;
      continue;
    }

    const roleSuffix = item.msg.modeRole ? ` (${item.msg.modeRole})` : '';
    toc.push(`- [🤖 ${item.providerName}${roleSuffix}](#${item.msgAnchor})`);
    index += 1;
  }

  return toc;
}

function contentWithDiagrams(message: ExportMessage): string {
  if (!message.diagrams?.length) return message.content;
  const diagrams = new Map(message.diagrams.map((diagram) => [diagram.id, diagram]));
  return message.content
    .split('\n')
    .map((line) => {
      const id = parseDiagramMarker(line);
      const diagram = id ? diagrams.get(id) : undefined;
      if (!diagram) return line;
      if (diagram.imageSrc && isSafeCapturedImageSrc(diagram.imageSrc)) {
        const label = (diagram.summary || 'Generated image').replace(/[\]\r\n]/g, ' ').trim();
        return `![${label}](${diagram.imageSrc})`;
      }
      if (!diagram.svg) return line;
      const label = (diagram.summary || 'SVG diagram').replace(/[\]\r\n]/g, ' ').trim();
      return `![${label}](data:image/svg+xml;base64,${encodeSvgBase64(diagram.svg)})`;
    })
    .join('\n');
}

function encodeSvgBase64(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function appendSnapshotProvenance(lines: string[], snapshot: ExecutionSnapshot): void {
  lines.push(`> Latest workflow: ${snapshot.graphId} v${snapshot.graphVersion}`);
  lines.push(`> Latest snapshot: ${snapshot.snapshotId}`);
  lines.push(`> Latest run app version: ${snapshot.appVersion}`);
  lines.push(`> Latest run (UTC): ${snapshot.createdAt}${snapshot.completedAt ? ` → ${snapshot.completedAt}` : ''}`);
  const adapterVersions = Object.entries(snapshot.adapterVersions)
    .filter((entry): entry is [keyof typeof AI_PROVIDERS, number] => entry[0] in AI_PROVIDERS && typeof entry[1] === 'number')
    .map(([provider, version]) => `${AI_PROVIDERS[provider].name} v${version}`);
  if (adapterVersions.length > 0) lines.push(`> Adapter versions: ${adapterVersions.join(', ')}`);
}

/** `multi-ai-chat-<mode>-YYYY-MM-DD-HH-mm-ss.md` */
export function exportFilename(mode: ChatMode, exportedAt: Date, presetId?: string): string {
  const ts = exportedAt.toISOString().slice(0, 19).replace(/[T:]/g, '-');
  return `multi-ai-chat-${presetId ?? mode}-${ts}.md`;
}
