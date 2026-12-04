export interface TranscriptGroupableMessage {
  id: string;
  role: 'user' | 'ai';
  modeRole?: string;
}

export interface TranscriptGroup<T extends TranscriptGroupableMessage> {
  key: string;
  label?: string;
  messages: T[];
}

// Consecutive AI replies that share a modeRole belong to the same round or step, so they collapse
// into one outline entry without parsing any locale-specific round wording.
export function groupTranscriptMessages<T extends TranscriptGroupableMessage>(
  messages: readonly T[],
): TranscriptGroup<T>[] {
  const groups: TranscriptGroup<T>[] = [];
  for (const message of messages) {
    const label = message.role === 'ai' ? message.modeRole : undefined;
    const last = groups[groups.length - 1];
    if (label && last && last.label === label) {
      last.messages.push(message);
      continue;
    }
    groups.push({ key: message.id, label, messages: [message] });
  }
  return groups;
}
