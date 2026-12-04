import type { Locale } from '../i18n/resolve';
import { t as translateKey } from '../i18n/t';

export interface TranscriptOutlineEntry {
  index: number;
  label: string;
}

/**
 * 轮次快速跳转条。
 *
 * 刻意渲染在转录区「上方」而不是滚动内容里：放在滚动内容里用 sticky 悬浮时，状态条会压在消息上，
 * 跳转与「正在阅读」判定都要额外补偿它的高度；放在外面则是普通一行，滑动时不会消失，也不会遮住任何消息。
 */
export function TranscriptOutline({
  entries,
  locale,
  onJump,
}: {
  entries: readonly TranscriptOutlineEntry[];
  locale: Locale;
  onJump: (index: number) => void;
}) {
  if (entries.length <= 1) return null;
  return (
    <nav aria-label={translateKey('transcript.outline', locale)} className="transcript-outline-bar mb-2 flex shrink-0 flex-wrap gap-1">
      {entries.map((entry) => (
        <button
          key={entry.index}
          type="button"
          className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[0.6875rem] text-zinc-600 transition hover:border-sky-400 hover:text-sky-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-sky-700 dark:hover:text-sky-200"
          onClick={() => onJump(entry.index)}
        >
          {entry.label}
        </button>
      ))}
    </nav>
  );
}
