// Portions adapted from teddashh/multi-ai-chat (MIT).
// Extended for Multi-AI Chat Desktop per docs/SPEC.md v1.1.

import type { AIProvider, BrainstormRoles, ChatMode, DebateRoles, ConsultRoles, CodingRoles, RoundtableRoles } from './types';

// === AI Provider Info ===

export const ALL_AI_PROVIDERS = ['chatgpt', 'claude', 'gemini', 'grok', 'meta', 'kimi', 'deepseek', 'doubao', 'qwen', 'wenxin', 'mistral'] as const satisfies readonly AIProvider[];

export const AI_PROVIDERS: Record<AIProvider, {
  name: string;
  url: string;
  loginUrl: string;
  color: string;
}> = {
  chatgpt: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    loginUrl: 'https://chatgpt.com/auth/login',
    color: '#10a37f',
  },
  claude: {
    name: 'Claude',
    url: 'https://claude.ai',
    loginUrl: 'https://claude.ai/login',
    color: '#d97706',
  },
  gemini: {
    name: 'Gemini',
    url: 'https://gemini.google.com',
    loginUrl: 'https://gemini.google.com/app',
    color: '#4285f4',
  },
  grok: {
    name: 'Grok',
    url: 'https://grok.com',
    loginUrl: 'https://grok.com',
    color: '#e11d48',
  },
  meta: {
    name: 'Meta AI',
    url: 'https://www.meta.ai',
    loginUrl: 'https://www.meta.ai',
    color: '#0668e1',
  },
  kimi: {
    name: 'Kimi',
    url: 'https://www.kimi.com/',
    loginUrl: 'https://www.kimi.com/',
    color: '#5256da',
  },
  deepseek: {
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    loginUrl: 'https://chat.deepseek.com/sign_in',
    color: '#4d6bfe',
  },
  doubao: {
    name: '豆包',
    url: 'https://www.doubao.com/chat/',
    loginUrl: 'https://www.doubao.com/chat/',
    color: '#3278ff',
  },
  qwen: {
    name: '千问',
    url: 'https://www.qianwen.com/',
    loginUrl: 'https://www.qianwen.com/',
    color: '#7c5cff',
  },
  wenxin: {
    name: '文心一言',
    url: 'https://wenxin.baidu.com/',
    loginUrl: 'https://wenxin.baidu.com/',
    color: '#2932e1',
  },
  mistral: {
    name: 'Mistral',
    url: 'https://chat.mistral.ai/',
    loginUrl: 'https://chat.mistral.ai/login',
    color: '#ff7000',
  },
};

export const DOCK_SLOT_PROVIDERS = ['chatgpt', 'claude', 'gemini', 'grok'] as const satisfies readonly AIProvider[];
export const DEFAULT_FREE_TARGET_PROVIDERS = ['chatgpt', 'claude', 'gemini', 'grok'] as const satisfies readonly AIProvider[];
export const ACTIVE_PROVIDER_COUNT = DEFAULT_FREE_TARGET_PROVIDERS.length;
export const MIN_ACTIVE_PROVIDERS = 1;

// === Mode Definitions ===

export const CHAT_MODES: Record<ChatMode, {
  name: string;
  description: string;
  icon: string;
  serial: boolean; // true = 串行, false = 平行
}> = {
  free: {
    name: '自由模式',
    description: '同時發給四家，各自獨立回答',
    icon: '⚡',
    serial: false,
  },
  debate: {
    name: '四方辯證',
    description: '正方 → 反方 → 判官 → 總結',
    icon: '⚔️',
    serial: true,
  },
  consult: {
    name: '多方諮詢',
    description: '雙源先答 → 審查補充 → 總結研究',
    icon: '🔍',
    serial: true,
  },
  coding: {
    name: 'Coding 模式',
    description: '規劃 → 審查 → 實作 → 測試 → 驗收（8 步）',
    icon: '💻',
    serial: true,
  },
  roundtable: {
    name: '道理辯證',
    description: '5 輪辯證螺旋 × 4 席，真理越辯越明',
    icon: '🔄',
    serial: true,
  },
};

// === Default Role Assignments ===

// Every built-in four-role setup starts with one seat per provider. Users can
// still customize assignments in Settings when a provider is unavailable.
export const DEFAULT_DEBATE_ROLES: DebateRoles = {
  pro: 'chatgpt',
  con: 'claude',
  judge: 'grok',
  summary: 'gemini',
};

export const DEFAULT_CONSULT_ROLES: ConsultRoles & { reviewer: AIProvider } = {
  first: 'chatgpt',
  second: 'grok',
  reviewer: 'claude',
  summary: 'gemini',
};

export const DEFAULT_CODING_ROLES: CodingRoles = {
  planner: 'gemini',
  reviewer: 'chatgpt',
  coder: 'claude',
  tester: 'grok',
};

export const DEFAULT_ROUNDTABLE_ROLES: RoundtableRoles & { third: AIProvider; fourth: AIProvider } = {
  first: 'claude',
  second: 'gemini',
  third: 'grok',
  fourth: 'chatgpt',
};
export const DEFAULT_BRAINSTORM_ROLES: BrainstormRoles & { third: AIProvider; fourth: AIProvider } = {
  first: 'claude',
  second: 'gemini',
  third: 'grok',
  fourth: 'chatgpt',
};
export const DEFAULT_ROUNDTABLE_ROUNDS = 5;
export type RoundtableRoundCount = 2 | 3 | 4 | 5;

const BRAINSTORM_SEAT_LENSES = [
  '实用用户价值、可落地执行选项，以及从想法到行动的清晰路径',
  '系统性思维、对人的长期影响、隐含约束与长期后果',
  '跨领域联想、视觉或多模态可能性，以及意想不到的跨界组合',
  '反共识视角、大胆实验、被忽略的边缘场景与非显而易见的机会',
  '生态杠杆、分发渠道、激励机制与复利式网络效应',
  '极简主义式的彻底做减法、成本压缩约束与低风险快速验证',
] as const;

export const BRAINSTORM_ROUND_COUNT = 12;
export const BRAINSTORM_PHASE_COUNT = 5;
export const BRAINSTORM_SPEAKERS_PER_ROUND = 4;

interface BrainstormHistoryItem {
  name: string;
  round: number;
  text: string;
}

export function brainstormPhaseForRound(round: number): number {
  if (round <= 2) return 1;
  if (round <= 6) return 2;
  if (round <= 8) return 3;
  if (round <= 10) return 4;
  return 5;
}

function brainstormRoundInstructions(round: number): string {
  const instructions: Record<number, string> = {
    1: '【界定挑战】提出 2～3 个不同角度的「我们如何才能……」问题框架，明确期望达成的目标，并揭示关键隐含假设，暂不急于选定解决方案。',
    2: '【梳理人群与场景】描绘核心用户、利益相关方、待办任务（Jobs）、痛点、未被满足的需求、无障碍/易用性顾虑，以及影响机会判断的证据缺口。',
    3: '【数量冲刺】快速产出 6～8 个实质不同的简洁创意。暂缓评判、不要排序，也不要因为可行性提前否决任何点子。',
    4: '【鼓励狂想】抛开常规限制，提出 5～7 个大胆甚至离经叛道的设想，并点出每个设想背后真正有价值的人类需求或核心机制。',
    5: '【跨界类比启发】从毫不相关的产品、服务、社区、自然界或其他行业借用机制，衍生出 4～6 个全新方向。',
    6: '【反转假设与覆盖边缘】把理所当然的规则倒过来思考，纳入被排除在外的边缘用户与失败边界条件，补充 4～6 个此前记录中缺失的新方向。',
    7: '【「是的，而且……」式共建】把前面出现的观点加以融合与延伸，生成 3～5 个更强的组合方案。明确指出每个组合脱胎于哪些早期想法，不要只是简单重复。',
    8: '【让有潜力的方向具象化】把 3 个体验或系统构想写成简短流程：目标用户 → 触发时机 → 核心机制 → 预期结果，并说明如果画成低保真草图或分镜该展示什么。',
    9: '【采收与聚类】将全部创意按有意义的主题聚类，识别共性规律与空白缺口，刻意保留有价值的少数派/异类想法，暂不选出唯一胜出者。',
    10: '【有意识地筛选组合】不要过早收缩，挑选一组平衡的候选组合：最理性的选择、最令人惊喜的方案、团队最青睐的方向、以及有意义的高赔率长线创意；明确说明筛选标准与取舍。',
    11: '【打磨可测试的概念简报】将候选组合中最具潜力的 2～3 个方向细化为概念简报，涵盖：目标用户、价值主张、核心体验、最危险的假设、低成本原型方案以及成功验证信号。',
    12: '【产出可决策的最终方案组合】按明确标准对 3～5 个方案进行排序，给出 1 个主推方案与 1 个大胆备选，坦诚列出尚未解决的风险，并定义最先执行的 3 个实验或行动步骤。',
  };
  return instructions[round] ?? instructions[BRAINSTORM_ROUND_COUNT];
}

function brainstormSpeakerInstructions(
  round: number,
  speakerPosition: number,
  speakersPerRound = BRAINSTORM_SPEAKERS_PER_ROUND,
  hasSummarySeat = false,
): string {
  const totalContributions = BRAINSTORM_ROUND_COUNT * speakersPerRound;
  if (round === BRAINSTORM_ROUND_COUNT && speakerPosition === speakersPerRound) {
    if (hasSummarySeat) {
      return '你是本轮最后一位发言的参与者。请专注提交你自己本席的最终决策方案组合与验证行动，无需替全场做总汇总（后续将由专门的最终汇总员统一整理各家成果）。';
    }
    return `你是最后一位发言者。请先给出你自己的独立判断，再将全部 ${totalContributions} 次发言整合成一份结构连贯的最终方案交给用户。保留有价值的分歧，不要制造虚假共识。`;
  }
  if (speakerPosition === speakersPerRound) {
    return '你负责本轮收尾。先补充真正的新增价值，再留下一份精炼的交接要点，为下一轮保留本轮最强创意、重要异类观点以及尚未解决的开放问题。';
  }
  if (speakerPosition === 1) {
    return '你负责开启本轮。基于此前完整记录提出独立的开场立场与新贡献，不要只是复述或总结前面几轮的内容。';
  }
  return '在前面同轮发言的基础上继续推进，结合你的专属视角补充不重复的新想法；在发散阶段坚持「是的，而且……」的共建心态，不要轻易否定非常规方向。';
}

function brainstormBuildPrompt(
  question: string,
  round: number,
  speakerPosition: number,
  provider: AIProvider,
  history: BrainstormHistoryItem[],
  speakersPerRound = BRAINSTORM_SPEAKERS_PER_ROUND,
  hasSummarySeat = false,
): string {
  const fittedHistory = fitRoundtableHistory(history, provider);
  const historyText = fittedHistory
    .map((item) => `【第 ${item.round} 轮・${item.name}】\n${item.text}`)
    .join('\n\n---\n\n');
  const historySection = historyText
    ? `── 以下是此前头脑风暴记录 ──\n\n${historyText}`
    : '目前尚无历史发言记录。';
  const phase = brainstormPhaseForRound(round);
  const totalContributions = BRAINSTORM_ROUND_COUNT * speakersPerRound;
  const lengthInstruction =
    round === BRAINSTORM_ROUND_COUNT && speakerPosition === speakersPerRound && !hasSummarySeat
      ? '请撰写一份结构完整、约 800～1500 字的最终综合方案。'
      : round === BRAINSTORM_ROUND_COUNT
        ? '本轮不设严格字数上限（建议 800～1500 字以上，以把最终方案与细节说透为准）。'
        : round >= 9
          ? '请将本次发言控制在约 300～500 字，采用精炼条目化输出，保留具体细节但不注水。'
          : '请将本次发言控制在约 200～300 字，直给核心要点与机制，不写空话铺垫。';
  return [
    `你是 ${AI_PROVIDERS[provider].name}，正在参加一场共 ${BRAINSTORM_ROUND_COUNT} 轮的多 AI 头脑风暴，当前为第 ${round} 轮第 ${speakerPosition}/${speakersPerRound} 位发言。${speakersPerRound} 个协作席位每轮各发言一次，共计 ${totalContributions} 次发言，且每轮发言顺序轮换。`,
    `当前处于第 ${phase}/${BRAINSTORM_PHASE_COUNT} 阶段。`,
    `你的专属思考视角是：${BRAINSTORM_SEAT_LENSES[(speakerPosition - 1) % BRAINSTORM_SEAT_LENSES.length]}。`,
    brainstormRoundInstructions(round),
    brainstormSpeakerInstructions(round, speakerPosition, speakersPerRound, hasSummarySeat),
    '若背景细节缺失请做出合理假设；不要反问用户做选择，也不要说「稍后继续」。',
    `请使用简体中文回复。${lengthInstruction}`,
    `原始议题：\n\n${question}`,
    historySection,
  ].join('\n\n');
}

// === Prompt Templates for Serial Modes ===

// High safety ceiling for combined downstream prompts; long pastes on ChatGPT/Kimi/Claude
// natively attach as TXT documents, so normal multi-round workflows stay uncut.
export const CONSULT_TOTAL_BUDGET_CHARS = 60000;
export const CONSULT_PROVIDER_BUDGET_CHARS: Record<AIProvider, number> = {
  chatgpt: 60000,
  claude: 60000,
  gemini: 80000,
  grok: 60000,
  meta: 32000,
  kimi: 60000,
  deepseek: 60000,
  doubao: 60000,
  qwen: 60000,
  wenxin: 60000,
  mistral: 60000,
};
export const CONSULT_SEGMENT_MAX_CHARS = 4500;

export function consultBudgetForProvider(provider?: AIProvider): number {
  return provider ? CONSULT_PROVIDER_BUDGET_CHARS[provider] : CONSULT_TOTAL_BUDGET_CHARS;
}

export function truncateConsultSegment(text: string, maxChars = CONSULT_SEGMENT_MAX_CHARS): string {
  if (text.length <= maxChars) return text;
  const noticeReserve = 40;
  const usable = Math.max(200, maxChars - noticeReserve);
  const headChars = Math.floor(usable * 0.78);
  const tailChars = Math.max(80, usable - headChars);
  const head = text.slice(0, headChars).trimEnd();
  const tail = text.slice(-tailChars).trimStart();
  const omitted = Math.max(0, text.length - head.length - tail.length);
  return `${head}\n\n[…中间内容因篇幅过长已省略，共省略 ${omitted} 字…]\n\n${tail}`;
}

function isUsableConsultReply(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (trimmed === '[Skipped]') return false;
  if (/^\[Error:\s*[\s\S]*\]$/.test(trimmed)) return false;
  if (/^I seem to be encountering an error\.\s*Can I try something else for you\??$/i.test(trimmed)) return false;
  return true;
}

export function fitConsultSegments(
  texts: readonly string[],
  totalBudget = CONSULT_TOTAL_BUDGET_CHARS,
): string[] {
  const total = texts.reduce((sum, text) => sum + text.length, 0);
  if (total <= totalBudget || texts.length === 0) return [...texts];

  // Give shorter replies their full length and distribute remaining budget fairly among longer ones.
  const limits = new Array<number>(texts.length).fill(0);
  const remaining = new Set<number>(texts.map((_, index) => index));
  let budgetLeft = totalBudget;

  while (remaining.size > 0) {
    const share = Math.floor(budgetLeft / remaining.size);
    let settledShort = false;
    for (const index of [...remaining]) {
      if (texts[index].length <= share) {
        limits[index] = texts[index].length;
        budgetLeft -= texts[index].length;
        remaining.delete(index);
        settledShort = true;
      }
    }
    if (!settledShort) {
      for (const index of remaining) {
        limits[index] = Math.max(400, share);
      }
      break;
    }
  }

  return texts.map((text, index) => truncateConsultSegment(text, limits[index]));
}

function fitRoundtableHistory(
  history: { name: string; round: number; text: string }[],
  targetProvider?: AIProvider,
): { name: string; round: number; text: string }[] {
  const usable = history.filter((item) => isUsableConsultReply(item.text));
  if (usable.length === 0) return [];
  const budget = consultBudgetForProvider(targetProvider);
  const total = usable.reduce((sum, item) => sum + item.text.length, 0);
  if (total <= budget) return usable;
  const fittedTexts = fitConsultSegments(
    usable.map((item) => item.text),
    budget,
  );
  return usable.map((item, index) => ({ ...item, text: fittedTexts[index] }));
}

export function roundtablePhaseForRound(round: number, totalRounds: number): number {
  if (totalRounds >= 5) return Math.min(5, Math.max(1, round));
  if (round <= 1) return 1;
  if (round >= totalRounds) return 5;
  if (totalRounds === 3) return 2;
  // totalRounds === 4 -> phases 1, 2, 3, 5
  return round;
}

export const PROMPTS = {
  brainstorm: {
    buildPrompt: brainstormBuildPrompt,
    summary: (
      question: string,
      history: { name: string; round: number; text: string }[],
      targetProvider?: AIProvider,
    ): string => {
      const maxRound = history.reduce((best, item) => Math.max(best, item.round), 0);
      const finalRound = maxRound > 0 ? maxRound : BRAINSTORM_ROUND_COUNT;
      const finalEntries = history.filter((item) => item.round === finalRound);
      const fitted = fitConsultSegments(
        finalEntries.map((entry) => (isUsableConsultReply(entry.text) ? entry.text : '（本轮未提交有效内容）')),
        consultBudgetForProvider(targetProvider),
      );
      const sections = finalEntries
        .map((entry, idx) => `【第 ${entry.round} 轮・${entry.name}】\n${fitted[idx]}`)
        .join('\n\n---\n\n');
      return `你是本次头脑风暴的最终汇总员，而非裁决者或新的讨论参与者。\n\n你的任务是完整、忠实地汇总各参与 AI 最后一轮提交的成果。\n\n原始议题：「${question}」\n\n── 以下是各参与 AI 最后一轮（第 ${finalRound} 轮）提交的完整成果 ──\n\n${sections}\n\n**汇总原则：**\n\n1. 合并实质相同的观点，但保留各方案的独特细节、具体构想和实现路径。\n2. 按主题归类，并准确标注创意来源；多个 AI 提出相同观点时，可共同标注。\n3. 保留相互矛盾的方案、少数派观点、非主流创意及尚未解决的问题。\n4. 不评价优劣，不进行排名，不筛选最佳方案，不强行形成共识。\n5. 不引入任何参与者未提出的新观点、事实、建议、案例或推论。\n6. 不得为了压缩篇幅而遗漏具有独立价值的创意，也不得将具体构想过度概括为宽泛的原则。\n7. 若某位 AI 最后一轮未提交有效内容、发生错误或被跳过，如实标注缺席即可，不得猜测、代答或补全其观点。\n\n**输出格式：**\n\n- **参与情况：** 简要列出有效提交成果的 AI，以及缺席或跳过的 AI。\n- **主题速览：** 简洁列出本次汇总涉及的主要主题，方便快速浏览，不代表重要性排序。\n- **完整成果汇总：** 按主题展开各项创意，保留具体内容及来源。\n- **分歧与未解问题：** 如实呈现仍然存在的不同方案及尚未解决的问题；若无相关内容，可省略此部分。\n\n汇总篇幅应以完整保留有效信息为准，不设固定字数限制。请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片、宫格组件或自定义进度条。\n\n你的职责是忠实整理本次头脑风暴的成果，而不是替参与者思考、评价或作出最终决定。`;
    },
  },
  debate: {
    pro: (question: string) =>
      `请从支持、赞同的角度回答以下问题，提出你最强的论点：\n\n${question}`,
    con: (question: string, proResponse: string) =>
      `用户问了：「${question}」\n\n正方提出了以下观点：\n${proResponse}\n\n请从反方的角度，针对以上正方观点提出反驳，指出其论点的弱点和盲点。`,
    pro2: (question: string, proResponse: string, conResponse: string, targetProvider?: AIProvider) => {
      const fitted = fitConsultSegments([proResponse, conResponse], consultBudgetForProvider(targetProvider));
      return `用户问了：「${question}」\n\n正方一辩观点：\n${fitted[0]}\n\n反方一辩反驳：\n${fitted[1]}\n\n你是正方二辩。请针对反方一辩的反驳进行有力回应，补强正方一辩未展开的关键证据与新视角，不要重复一辩已经说过的内容。`;
    },
    con2: (
      question: string,
      proResponse: string,
      conResponse: string,
      pro2Response?: string,
      targetProvider?: AIProvider,
    ) => {
      const segments = pro2Response && isUsableConsultReply(pro2Response)
        ? [proResponse, conResponse, pro2Response]
        : [proResponse, conResponse];
      const fitted = fitConsultSegments(segments, consultBudgetForProvider(targetProvider));
      const pro2Section = fitted[2] ? `\n\n正方二辩补充与回应：\n${fitted[2]}` : '';
      return `用户问了：「${question}」\n\n正方一辩观点：\n${fitted[0]}\n\n反方一辩观点：\n${fitted[1]}${pro2Section}\n\n你是反方二辩。请针对正方的核心论点与最新回应提出更深层的反驳，点出反方一辩尚未涵盖的风险、代价或反例。`;
    },
    judge: (question: string, proResponse: string, conResponse: string) =>
      `用户问了：「${question}」\n\n正方观点：\n${proResponse}\n\n反方观点：\n${conResponse}\n\n你是裁判。请不要选边站，而是：\n1. 分别评论正反两方论点的逻辑强度与弱点\n2. 指出双方论述中被忽略的盲点或隐含假设\n3. 列出哪些争议是真分歧、哪些只是语义或角度差异\n4. 给出这场辩论目前的焦点在哪\n\n你的工作不是下结论，而是把论点的结构梳理清楚，让后面的总结方能站在更高的视角收敛。`,
    judgeMulti: (
      question: string,
      entries: Array<{ label: string; text: string }>,
      targetProvider?: AIProvider,
    ) => {
      if (entries.length === 2) {
        return PROMPTS.debate.judge(question, entries[0].text, entries[1].text);
      }
      const usable = entries.filter((entry) => isUsableConsultReply(entry.text));
      const active = usable.length > 0 ? usable : entries;
      const fitted = fitConsultSegments(
        active.map((entry) => entry.text),
        consultBudgetForProvider(targetProvider),
      );
      const sections = active.map((entry, idx) => `${entry.label}：\n${fitted[idx]}`).join('\n\n');
      return `用户问了：「${question}」\n\n${sections}\n\n你是裁判。请不要选边站，而是：\n1. 分别评论正反双方各位辩手论点的逻辑强度与弱点\n2. 指出双方论述中被忽略的盲点或隐含假设\n3. 列出哪些争议是真分歧、哪些只是语义或角度差异\n4. 给出这场辩论目前的焦点在哪\n\n你的工作不是下结论，而是把论点的结构梳理清楚，让后面的总结方能站在更高的视角收敛。`;
    },
    summary: (question: string, proResponse: string, conResponse: string, judgeResponse: string) =>
      `用户问了：「${question}」\n\n正方观点：\n${proResponse}\n\n反方观点：\n${conResponse}\n\n裁判评论：\n${judgeResponse}\n\n请综合正反双方的论点与裁判的评析，指出各自的优缺点，并补上你自己的观点和结论。请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片或自定义进度条。`,
    summaryMulti: (
      question: string,
      entries: Array<{ label: string; text: string }>,
      judgeResponse: string,
      targetProvider?: AIProvider,
    ) => {
      if (entries.length === 2) {
        return PROMPTS.debate.summary(question, entries[0].text, entries[1].text, judgeResponse);
      }
      const usable = entries.filter((entry) => isUsableConsultReply(entry.text));
      const active = usable.length > 0 ? usable : entries;
      const includeJudge = isUsableConsultReply(judgeResponse);
      const allTexts = includeJudge
        ? [...active.map((entry) => entry.text), judgeResponse]
        : active.map((entry) => entry.text);
      const fitted = fitConsultSegments(allTexts, consultBudgetForProvider(targetProvider));
      const sections = active.map((entry, idx) => `${entry.label}：\n${fitted[idx]}`).join('\n\n');
      const judgeSection = includeJudge ? `\n\n裁判评论：\n${fitted[active.length]}` : '';
      return `用户问了：「${question}」\n\n${sections}${judgeSection}\n\n请综合正反双方各位辩手的论点与裁判的评析，指出各自的优缺点，并补上你自己的观点和最终结论。请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片或自定义进度条。`;
    },
  },
  consult: {
    first: (question: string) => question,
    second: (question: string) => question,
    initial: (question: string, _initialCount: number) => question,
    reviewer: (
      question: string,
      firstResponse: string,
      firstName: string,
      secondResponse: string,
      secondName: string,
    ) =>
      `用户问了：「${question}」\n\n${firstName} 的回答：\n${firstResponse}\n\n${secondName} 的回答：\n${secondResponse}\n\n请检查两人说得对不对，对比他们的差异，指出谁的观点更完整，有没有遗漏或错误。也请你做些研究，补上你自己的答案。`,
    reviewerMulti: (
      question: string,
      entries: Array<{ name: string; text: string }>,
      targetProvider?: AIProvider,
    ) => {
      const usableEntries = entries.filter((entry) => isUsableConsultReply(entry.text));
      const activeEntries = usableEntries.length > 0 ? usableEntries : entries;
      const fitted = fitConsultSegments(
        activeEntries.map((entry) => entry.text),
        consultBudgetForProvider(targetProvider),
      );
      if (activeEntries.length === 2 && entries.length === 2) {
        return PROMPTS.consult.reviewer(
          question,
          fitted[0],
          activeEntries[0].name,
          fitted[1],
          activeEntries[1].name,
        );
      }
      const sections = activeEntries
        .map((entry, index) => `${entry.name} 的回答：\n${fitted[index]}`)
        .join('\n\n');
      return `用户问了：「${question}」\n\n${sections}\n\n请检查以上 ${activeEntries.length} 位的回答是否准确，对比他们的核心差异，指出谁的观点更完整、有没有遗漏或错误，并补上你自己的审查观点与关键补充。`;
    },
    summary: (
      question: string,
      firstResponse: string,
      firstName: string,
      secondResponse: string,
      secondName: string,
      reviewerResponse: string,
      reviewerName: string,
    ) =>
      `用户问了：「${question}」\n\n${firstName} 的回答：\n${firstResponse}\n\n${secondName} 的回答：\n${secondResponse}\n\n${reviewerName} 的审查：\n${reviewerResponse}\n\n请综合以上三位的回答，找出共识与分歧，总结他们的说法，并做点研究补上你自己的最终答案。请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片或自定义进度条。`,
    summaryMulti: (
      question: string,
      entries: Array<{ name: string; text: string }>,
      reviewer?: { name: string; text: string },
      targetProvider?: AIProvider,
    ) => {
      const usableEntries = entries.filter((entry) => isUsableConsultReply(entry.text));
      const activeEntries = usableEntries.length > 0 ? usableEntries : entries;
      const activeReviewer = reviewer && isUsableConsultReply(reviewer.text) ? reviewer : undefined;
      const allTexts = activeReviewer
        ? [...activeEntries.map((entry) => entry.text), activeReviewer.text]
        : activeEntries.map((entry) => entry.text);
      const fitted = fitConsultSegments(allTexts, consultBudgetForProvider(targetProvider));
      if (activeEntries.length === 2 && entries.length === 2 && activeReviewer) {
        return PROMPTS.consult.summary(
          question,
          fitted[0],
          activeEntries[0].name,
          fitted[1],
          activeEntries[1].name,
          fitted[2],
          activeReviewer.name,
        );
      }
      const sections = activeEntries
        .map((entry, index) => `${entry.name} 的回答：\n${fitted[index]}`)
        .join('\n\n');
      const reviewSection = activeReviewer
        ? `\n\n${activeReviewer.name} 的审查：\n${fitted[activeEntries.length]}`
        : '';
      const totalCount = activeEntries.length + (activeReviewer ? 1 : 0);
      return `用户问了：「${question}」\n\n${sections}${reviewSection}\n\n请综合以上 ${totalCount} 份内容，提炼共识与关键分歧，去芜存菁并给出你自己的最终完整答案。请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片或自定义进度条。`;
    },
  },
  roundtable: {
    /**
     * 辩证螺旋 (Dialectical Spiral) — 可调 2~5 轮 × 2~6 席 + 可选最终总结席
     */
    buildPrompt: (
      question: string,
      round: number,
      speakerName: string,
      history: { name: string; round: number; text: string }[],
      totalRounds = DEFAULT_ROUNDTABLE_ROUNDS,
      seatCount = 4,
      targetProvider?: AIProvider,
    ): string => {
      const phase = roundtablePhaseForRound(round, totalRounds);
      const roundInstructions: Record<number, string> = {
        1: `你是 ${speakerName}。这是一场${totalRounds}轮辩证，${seatCount}位 AI 轮流发言，目标是「真理越辩越明」。\n\n【第一轮・开场立论】\n请针对以下议题，提出你独特的观点和立场。选一个你最有信心的角度深入阐述，不要试图面面俱到。\n\n要求：有明确立场、有具体论据、有逻辑推演。请充分展开你的核心论点、具体论据与边界条件，避免空泛概括（建议 800-1500 字，复杂议题可适当展开）。`,

        2: `你是 ${speakerName}。\n\n【第二轮・交叉质疑】\n请仔细读完其他人第一轮的论点，然后：\n1. 指出你认为最有问题的 1-2 个论点，具体说明为什么不同意\n2. 承认哪些点你觉得说得有道理（不能跳过这步）\n3. 提出一个其他人都没提到的新角度\n\n不要全盘否定，也不要和稀泥。要有建设性的冲突。`,

        3: `你是 ${speakerName}。\n\n【第三轮・攻防深化】\n你的论点在上一轮被质疑了。请：\n1. 针对被质疑的部分做出具体回应（不能回避）\n2. 如果你被说服了某些点，坦承修正你的立场 — 改变想法不是弱点，是思考能力的展现\n3. 在修正后的基础上，深化你最核心的论点\n\n目标：让你的论点更精准、更有力。`,

        4: `你是 ${speakerName}。\n\n【第四轮・核心收敛】\n经过前面几轮辩论，请做一次结构性的梳理：\n1. 列出目前各方的共识（哪些点大家其实是同意的？）\n2. 列出真正的核心分歧（哪些是根本性的不同意见？）\n3. 辨别假分歧（哪些争论其实只是语义差异或角度不同？）\n4. 对核心分歧，说明你为什么坚持你的立场 — 不要为了和谐而放弃你认为对的事\n\n目标：把辩论聚焦到真正重要的问题上。`,

        5: `你是 ${speakerName}。\n\n【最终轮・真理浮现】\n这是最后一轮。请给出你的最终结论：\n1. 经过前面几轮辩论，你的立场改变了多少？具体哪些观点改变了你的想法？\n2. 你认为这个议题的「真理」在哪里？（可以是多元的）\n3. 还有哪些问题是这场辩论没能解决的？\n\n坦诚 > 正确。展现你的思考过程。`,
      };

      let prompt = `${roundInstructions[phase] ?? roundInstructions[5]}\n\n议题：「${question}」`;

      const usableHistory = fitRoundtableHistory(history, targetProvider);
      if (usableHistory.length > 0) {
        const historyText = usableHistory
          .map((h) => `【第${h.round}轮・${h.name}】\n${h.text}`)
          .join('\n\n---\n\n');
        prompt += `\n\n── 以下是目前的辩论记录 ──\n\n${historyText}`;
      }

      return prompt;
    },
    summary: (
      question: string,
      history: { name: string; round: number; text: string }[],
      targetProvider?: AIProvider,
    ): string => {
      const usableHistory = fitRoundtableHistory(history, targetProvider);
      const historyText = usableHistory
        .map((h) => `【第${h.round}轮・${h.name}】\n${h.text}`)
        .join('\n\n---\n\n');
      return `你是本场圆桌讨论的最终总结主持人。\n\n原始需求／议题：「${question}」\n\n── 以下是完整讨论记录 ──\n\n${historyText}\n\n请基于以上多轮讨论，给出一份清晰、可直接落地的最终结论：\n1. 各方已达成的核心共识\n2. 关键分歧与你的最终权衡判断\n3. 明确的最终建议方案与优先执行步骤\n4. 仍需注意的风险或待验证假设\n\n请仅使用标准 Markdown（标题、表格、列表）或 Mermaid 图表输出，不要使用网页交互卡片、宫格组件或自定义进度条。`;
    },
  },
  coding: {
    // Step 1: Planner writes spec
    plannerSpec: (question: string) =>
      `你是软件架构规划师。请针对以下需求，写出完整的实现计划：\n1. 需求分析与边界条件\n2. 技术选型与理由\n3. 文件结构\n4. 每个模块的职责与接口定义\n5. 关键算法的伪代码\n6. 可能的 edge cases\n\n计划要完整到「不需要再问问题就能直接写 code」。\n\n需求：${question}`,

    // Step 2: Reviewer reviews spec
    reviewerSpec: (question: string, spec: string, plannerName: string) =>
      `你是严格的技术审查者。${plannerName} 针对以下需求写了一份实现计划：\n\n需求：${question}\n\n计划：\n${spec}\n\n请严格审查：\n1. 逻辑漏洞？\n2. 漏掉的 edge cases？\n3. 安全性问题？\n4. 架构设计是否合理？\n5. 有没有更好的做法？\n\n不要当好人，你的工作就是挑毛病。同时也指出计划中做得好的部分。`,

    // Step 3: Coder writes v1
    coderV1: (question: string, spec: string, plannerName: string, specReview: string, reviewerName: string) =>
      `你是资深工程师。请根据以下规格和审查意见，写出第一版完整实现代码。\n\n需求：${question}\n\n${plannerName} 的规格：\n${spec}\n\n${reviewerName} 的审查意见：\n${specReview}\n\n要求：\n1. 处理审查中提到的所有问题\n2. 补上错误处理和 edge cases\n3. 如果规格和审查有矛盾，用你的专业判断选择\n\n这是第一版，后面还有 code review 和测试机会，所以先完成核心功能。`,

    // Step 4: Reviewer reviews code
    reviewerCode: (question: string, code: string, coderName: string) =>
      `你是严格的 Code Reviewer。${coderName} 根据规格写了第一版代码。\n\n原始需求：${question}\n\n${coderName} 的代码（v1）：\n${code}\n\n请做完整的 code review：\n1. 有没有 bug 或逻辑错误？\n2. 有没有漏掉的 edge cases？\n3. 代码质量：命名、结构、可读性\n4. 性能问题？\n5. 安全性问题？\n\n列出每个问题的严重程度（Critical / Major / Minor）和具体修正建议。`,

    // Step 4b (optional): Second Reviewer — security, concurrency & performance review
    reviewer2Code: (question: string, code: string, coderName: string) =>
      `你是第二位独立 Code Reviewer，专注于安全性、并发竞态、性能瓶颈与架构可维护性。${coderName} 根据规格写了第一版代码。\n\n原始需求：${question}\n\n${coderName} 的代码（v1）：\n${code}\n\n请从不同于常规语法检查的深层视角审查：\n1. 安全性与输入验证漏洞？\n2. 状态管理、异步/并发或资源泄漏风险？\n3. 性能瓶颈与可扩展性问题？\n4. 模块耦合与长期维护风险？\n\n列出每个问题的严重程度（Critical / Major / Minor）和具体修正建议。`,

    // Step 5: Tester writes test cases + hunts bugs
    testerCases: (question: string, code: string, coderName: string) =>
      `你是严格的测试工程师（QA）。${coderName} 写了第一版代码，请你从测试视角挑问题。\n\n原始需求：${question}\n\n${coderName} 的代码（v1）：\n${code}\n\n请：\n1. 列出关键的测试用例（正常路径、边界条件、异常输入、并发/状态问题）\n2. 推演每个测试用例在这份 code 上会不会 pass，如果会失败，具体说明为什么\n3. 找出 code review 视角不容易看出、但跑测试才会爆的 bug（race condition、资源泄漏、边界溢出等）\n4. 如果适用，给出可直接使用的测试 code（unit test 或 integration test）\n\n目标：用测试的角度补强 code review 漏掉的问题。`,

    // Step 5b (optional): Second Tester — extreme edge cases & adversarial testing
    tester2Cases: (question: string, code: string, coderName: string) =>
      `你是第二位独立测试工程师，专攻极端边界、异常恢复与对抗性测试。${coderName} 写了第一版代码。\n\n原始需求：${question}\n\n${coderName} 的代码（v1）：\n${code}\n\n请设计并推演：\n1. 极端输入（空值、超大数据量、畸形编码、越界参数）\n2. 失败与异常恢复（网络中断、超时、部分失败、重入/重复调用）\n3. 状态一致性与回归风险\n4. 针对你发现的高风险场景给出具体修正建议或测试用例。`,

    // Step 6: Coder fixes → v2 (based on review + tests)
    coderV2: (
      question: string,
      codeV1: string,
      codeReview: string,
      reviewerName: string,
      testReport: string,
      testerName: string,
    ) =>
      `你是资深工程师。${reviewerName} 做了 code review，${testerName} 做了测试分析。\n\n原始需求：${question}\n\n你的 v1 代码：\n${codeV1}\n\n${reviewerName} 的 code review：\n${codeReview}\n\n${testerName} 的测试报告：\n${testReport}\n\n请根据 review 与测试发现的问题修正代码，产出 v2。要求：\n1. 处理所有 Critical 和 Major 问题\n2. 确保代码能通过 Tester 列出的所有测试用例\n3. 在关键修改处加上简短注释说明为什么改\n4. 如果你不同意某个 review 或测试意见，说明理由\n\n输出完整的 v2 代码。`,

    coderV2Multi: (
      question: string,
      codeV1: string,
      feedbackEntries: Array<{ label: string; text: string }>,
      targetProvider?: AIProvider,
    ) => {
      const usable = feedbackEntries.filter((entry) => isUsableConsultReply(entry.text));
      const active = usable.length > 0 ? usable : feedbackEntries;
      const fitted = fitConsultSegments(
        [codeV1, ...active.map((entry) => entry.text)],
        consultBudgetForProvider(targetProvider),
      );
      const sections = active.map((entry, idx) => `${entry.label}：\n${fitted[idx + 1]}`).join('\n\n');
      return `你是资深工程师。团队已完成多视角 code review 与测试分析。\n\n原始需求：${question}\n\n你的 v1 代码：\n${fitted[0]}\n\n${sections}\n\n请根据以上所有审查与测试发现的问题修正代码，产出 v2。要求：\n1. 处理所有 Critical 和 Major 问题\n2. 确保代码能通过所有测试用例与边界条件\n3. 在关键修改处加上简短注释说明为什么改\n4. 如果你不同意某个审查或测试意见，说明理由\n\n输出完整的 v2 代码。`;
    },

    // Step 7: Planner does acceptance
    plannerAcceptance: (question: string, codeV2: string, coderName: string, originalSpec: string) =>
      `你是软件架构规划师，同时也是这个需求的提出者。${coderName} 已经根据规格、code review 和测试报告修正了代码。\n\n原始需求：${question}\n\n你当初的规格：\n${originalSpec}\n\n${coderName} 的 v2 代码：\n${codeV2}\n\n请做验收测试：\n1. v2 是否完整实现了原始需求的每一个功能点？\n2. 是否符合你的架构设计？\n3. 有没有偏离规格的地方？\n4. 还有什么需要调整的？\n\n如果都通过，明确说「验收通过」。如果有问题，列出需要修正的项目。`,

    // Step 8: Coder final fix
    coderFinal: (question: string, codeV2: string, acceptance: string, plannerName: string) =>
      `你是资深工程师。${plannerName} 对你的 v2 代码做了验收测试。\n\n原始需求：${question}\n\n你的 v2 代码：\n${codeV2}\n\n${plannerName} 的验收结果：\n${acceptance}\n\n如果验收通过，输出最终版代码（可做最后的 polish）。\n如果有需要修正的项目，处理后输出最终版。\n\n这是最终版，请确保：\n1. 所有验收意见已处理\n2. 代码可以直接使用\n3. 必要的文档或使用说明已包含`,
  },
};

export const SSO_ALLOWLIST_HOSTS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'appleid.apple.com',
  'login.microsoftonline.com',
  'login.live.com',
  'github.com',
] as const;

export const PULL_MAX_DECODED_BYTES = 1_048_576;
export const OUTBOX_MAX_BYTES = 10_485_760;
export const POLL_PULL_MS = 500;
