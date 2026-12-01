import { AI_PROVIDERS, brainstormPhaseForRound, PROMPTS } from '../../../shared/constants';
import type { AIProvider } from '../../../shared/types';
import type { I18nKey } from '../../i18n/keys';
import type { Locale } from '../../i18n/resolve';
import { formatI18n, t } from '../../i18n/t';
import type { HistoryItem, PromptArg, TextCondition, TextRef, TextTemplate, WorkflowGraph } from './types';

export interface PromptBuilderContext {
  graph: WorkflowGraph;
  nodeId?: string;
  provider?: AIProvider;
  targets?: AIProvider[];
  locale?: Locale;
}

export interface TextResolverContext {
  resolveTextRef: (ref: TextRef) => string;
}

type PromptBuilderArg = string | number | HistoryItem[] | undefined;
type PromptBuilder = (args: PromptBuilderArg[], context: PromptBuilderContext) => string;
type TextConditionEvaluator = (condition: TextCondition, context: TextResolverContext) => boolean;

function providerName(provider?: AIProvider): string {
  return provider ? AI_PROVIDERS[provider].name : '';
}

const ROUNDTABLE_PHASE_KEYS = [
  'workflowRole.roundtable.phase1',
  'workflowRole.roundtable.phase2',
  'workflowRole.roundtable.phase3',
  'workflowRole.roundtable.phase4',
  'workflowRole.roundtable.phase5',
] as const satisfies readonly I18nKey[];

function uiLocale(context: PromptBuilderContext): Locale {
  return context.locale ?? 'en';
}

function translate(
  key: I18nKey,
  context: PromptBuilderContext,
  values: Record<string, string | number | undefined> = {},
): string {
  return formatI18n(t(key, uiLocale(context)), values);
}

function formatNameList(names: string[], locale: Locale): string {
  const filtered = names.filter(Boolean);
  if (filtered.length < 2) return filtered[0] ?? '';
  if (locale === 'ja') return filtered.join('、');
  if (locale === 'zh-CN') return `${filtered.slice(0, -1).join('、')}和${filtered[filtered.length - 1]}`;
  const conjunction = locale === 'zh-TW' ? '與' : locale === 'de' ? 'und' : 'and';
  if (filtered.length === 2) return `${filtered[0]} ${conjunction} ${filtered[1]}`;
  const separator = locale === 'zh-TW' ? '、' : ', ';
  const prefix = filtered.slice(0, -1).join(separator);
  if (locale === 'en') return `${prefix}, ${conjunction} ${filtered[filtered.length - 1]}`;
  return `${prefix} ${conjunction} ${filtered[filtered.length - 1]}`;
}

function targetNames(context: PromptBuilderContext): string {
  return formatNameList((context.targets ?? []).map((provider) => AI_PROVIDERS[provider].name), uiLocale(context));
}

function roleLabel(key: I18nKey, context: PromptBuilderContext): string {
  return translate(key, context);
}

function providerStepStatus(icon: string, key: I18nKey, context: PromptBuilderContext): string {
  return translate('workflowStatus.providerStep', context, {
    icon,
    provider: providerName(context.provider),
    step: roleLabel(key, context),
  });
}

function numberedProviderStepStatus(number: number, key: I18nKey, context: PromptBuilderContext): string {
  return translate('workflowStatus.numberedProviderStep', context, {
    number,
    total: 8,
    provider: providerName(context.provider),
    step: roleLabel(key, context),
  });
}

function arg(args: PromptBuilderArg[], index: number): string {
  const value = args[index];
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function numberArg(args: PromptBuilderArg[], index: number): number {
  const value = args[index];
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return 0;
}

function historyArg(args: PromptBuilderArg[], index: number): { name: string; round: number; text: string }[] {
  const value = args[index];
  if (!Array.isArray(value)) return [];
  return value as { name: string; round: number; text: string }[];
}

export const promptBuilders: Record<string, PromptBuilder> = {
  'brainstorm.buildPrompt': (args, context) =>
    PROMPTS.brainstorm.buildPrompt(
      arg(args, 0),
      numberArg(args, 1),
      numberArg(args, 2),
      context.provider ?? 'chatgpt',
      historyArg(args, 3),
      args[4] !== undefined ? numberArg(args, 4) : undefined,
      args[5] !== undefined ? Boolean(numberArg(args, 5)) : false,
    ),
  'brainstorm.summary': (args, context) =>
    PROMPTS.brainstorm.summary(arg(args, 0), historyArg(args, 1), context.provider),
  'label.brainstorm.round': (args, context) =>
    translate('workflowRole.brainstorm.round', context, { round: numberArg(args, 0) }),
  'status.brainstorm.round': (args, context) => {
    const round = numberArg(args, 0);
    return translate('workflowStatus.brainstormRound', context, {
      round,
      phase: brainstormPhaseForRound(round),
      seat: numberArg(args, 1),
      provider: providerName(context.provider),
    });
  },
  'free.input': (args) => arg(args, 0),
  'status.free.targets': (_args, context) => translate('workflowStatus.freeTargets', context, { providers: targetNames(context) }),
  'debate.pro': (args) => PROMPTS.debate.pro(arg(args, 0)),
  'debate.con': (args) => PROMPTS.debate.con(arg(args, 0), arg(args, 1)),
  'debate.pro2': (args, context) => PROMPTS.debate.pro2(arg(args, 0), arg(args, 1), arg(args, 2), context.provider),
  'debate.con2': (args, context) =>
    PROMPTS.debate.con2(
      arg(args, 0),
      arg(args, 1),
      arg(args, 2),
      args[3] !== undefined ? arg(args, 3) : undefined,
      context.provider,
    ),
  'debate.judge': (args) => PROMPTS.debate.judge(arg(args, 0), arg(args, 1), arg(args, 2)),
  'debate.judgeMulti': (args, context) => {
    const entries: Array<{ label: string; text: string }> = [];
    for (let index = 1; index + 1 < args.length; index += 2) {
      entries.push({ text: arg(args, index), label: arg(args, index + 1) });
    }
    return PROMPTS.debate.judgeMulti(arg(args, 0), entries, context.provider);
  },
  'debate.summary': (args) => PROMPTS.debate.summary(arg(args, 0), arg(args, 1), arg(args, 2), arg(args, 3)),
  'debate.summaryMulti': (args, context) => {
    const entries: Array<{ label: string; text: string }> = [];
    for (let index = 2; index + 1 < args.length; index += 2) {
      entries.push({ text: arg(args, index), label: arg(args, index + 1) });
    }
    return PROMPTS.debate.summaryMulti(arg(args, 0), entries, arg(args, 1), context.provider);
  },
  'label.debate.pro': (_args, context) => roleLabel('workflowRole.debate.pro', context),
  'label.debate.con': (_args, context) => roleLabel('workflowRole.debate.con', context),
  'label.debate.pro2': (_args, context) => roleLabel('workflowRole.debate.pro2', context),
  'label.debate.con2': (_args, context) => roleLabel('workflowRole.debate.con2', context),
  'label.debate.judge': (_args, context) => roleLabel('workflowRole.debate.judge', context),
  'label.debate.summary': (_args, context) => roleLabel('workflowRole.debate.summary', context),
  'status.debate.pro': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.pro', context),
  'status.debate.con': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.con', context),
  'status.debate.pro2': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.pro2', context),
  'status.debate.con2': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.con2', context),
  'status.debate.judge': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.judge', context),
  'status.debate.summary': (_args, context) => providerStepStatus('⚔️', 'workflowRole.debate.summary', context),
  'consult.first': (args) => PROMPTS.consult.first(arg(args, 0)),
  'consult.second': (args) => PROMPTS.consult.second(arg(args, 0)),
  'consult.initial': (args) => PROMPTS.consult.initial(arg(args, 0), numberArg(args, 1)),
  'consult.reviewer': (args, context) =>
    PROMPTS.consult.reviewerMulti(
      arg(args, 0),
      [
        { text: arg(args, 1), name: arg(args, 2) },
        { text: arg(args, 3), name: arg(args, 4) },
      ],
      context.provider,
    ),
  'consult.reviewerMulti': (args, context) => {
    const entries: Array<{ name: string; text: string }> = [];
    for (let index = 1; index + 1 < args.length; index += 2) {
      entries.push({ text: arg(args, index), name: arg(args, index + 1) });
    }
    return PROMPTS.consult.reviewerMulti(arg(args, 0), entries, context.provider);
  },
  'consult.summary': (args, context) =>
    PROMPTS.consult.summaryMulti(
      arg(args, 0),
      [
        { text: arg(args, 1), name: arg(args, 2) },
        { text: arg(args, 3), name: arg(args, 4) },
      ],
      { text: arg(args, 5), name: arg(args, 6) },
      context.provider,
    ),
  'consult.summaryMulti': (args, context) => {
    const includeReviewer = numberArg(args, 1) === 1;
    const reviewer = includeReviewer ? { text: arg(args, 2), name: arg(args, 3) } : undefined;
    const startIndex = includeReviewer ? 4 : 2;
    const entries: Array<{ name: string; text: string }> = [];
    for (let index = startIndex; index + 1 < args.length; index += 2) {
      entries.push({ text: arg(args, index), name: arg(args, index + 1) });
    }
    return PROMPTS.consult.summaryMulti(arg(args, 0), entries, reviewer, context.provider);
  },
  'label.consult.first': (_args, context) => roleLabel('workflowRole.consult.first', context),
  'label.consult.second': (_args, context) => roleLabel('workflowRole.consult.second', context),
  'label.consult.third': (_args, context) => roleLabel('workflowRole.consult.third', context),
  'label.consult.fourth': (_args, context) => roleLabel('workflowRole.consult.fourth', context),
  'label.consult.reviewer': (_args, context) => roleLabel('workflowRole.consult.reviewer', context),
  'label.consult.summary': (_args, context) => roleLabel('workflowRole.consult.summary', context),
  'status.consult.initial': (args, context) =>
    translate('workflowStatus.consultInitial', context, {
      providers: formatNameList(
        args.map((_, index) => arg(args, index)),
        uiLocale(context),
      ),
    }),
  'status.consult.reviewer': (_args, context) => providerStepStatus('🔍', 'workflowRole.consult.reviewer', context),
  'status.consult.summary': (_args, context) => providerStepStatus('🔍', 'workflowRole.consult.summary', context),
  'coding.plannerSpec': (args) => PROMPTS.coding.plannerSpec(arg(args, 0)),
  'coding.reviewerSpec': (args) => PROMPTS.coding.reviewerSpec(arg(args, 0), arg(args, 1), arg(args, 2)),
  'coding.coderV1': (args) => PROMPTS.coding.coderV1(arg(args, 0), arg(args, 1), arg(args, 2), arg(args, 3), arg(args, 4)),
  'coding.reviewerCode': (args) => PROMPTS.coding.reviewerCode(arg(args, 0), arg(args, 1), arg(args, 2)),
  'coding.reviewer2Code': (args) => PROMPTS.coding.reviewer2Code(arg(args, 0), arg(args, 1), arg(args, 2)),
  'coding.testerCases': (args) => PROMPTS.coding.testerCases(arg(args, 0), arg(args, 1), arg(args, 2)),
  'coding.tester2Cases': (args) => PROMPTS.coding.tester2Cases(arg(args, 0), arg(args, 1), arg(args, 2)),
  'coding.coderV2': (args) => PROMPTS.coding.coderV2(arg(args, 0), arg(args, 1), arg(args, 2), arg(args, 3), arg(args, 4), arg(args, 5)),
  'coding.coderV2Multi': (args, context) => {
    const entries: Array<{ label: string; text: string }> = [];
    for (let index = 2; index + 2 < args.length; index += 3) {
      entries.push({
        text: arg(args, index),
        label: `${arg(args, index + 1)} 的${arg(args, index + 2)}`,
      });
    }
    return PROMPTS.coding.coderV2Multi(arg(args, 0), arg(args, 1), entries, context.provider);
  },
  'coding.plannerAcceptance': (args) => PROMPTS.coding.plannerAcceptance(arg(args, 0), arg(args, 1), arg(args, 2), arg(args, 3)),
  'coding.coderFinal': (args) => PROMPTS.coding.coderFinal(arg(args, 0), arg(args, 1), arg(args, 2), arg(args, 3)),
  'label.coding.plannerSpec': (_args, context) => roleLabel('workflowRole.coding.plannerSpec', context),
  'label.coding.reviewerSpec': (_args, context) => roleLabel('workflowRole.coding.reviewerSpec', context),
  'label.coding.coderV1': (_args, context) => roleLabel('workflowRole.coding.coderV1', context),
  'label.coding.reviewerCode': (_args, context) => roleLabel('workflowRole.coding.reviewerCode', context),
  'label.coding.reviewer2Code': (_args, context) => roleLabel('workflowRole.coding.reviewer2Code', context),
  'label.coding.testerCases': (_args, context) => roleLabel('workflowRole.coding.testerCases', context),
  'label.coding.tester2Cases': (_args, context) => roleLabel('workflowRole.coding.tester2Cases', context),
  'label.coding.coderV2': (_args, context) => roleLabel('workflowRole.coding.coderV2', context),
  'label.coding.plannerAcceptance': (_args, context) => roleLabel('workflowRole.coding.plannerAcceptance', context),
  'label.coding.coderFinal': (_args, context) => roleLabel('workflowRole.coding.coderFinal', context),
  'status.coding.plannerSpec': (_args, context) => numberedProviderStepStatus(1, 'workflowRole.coding.plannerSpec', context),
  'status.coding.reviewerSpec': (_args, context) => numberedProviderStepStatus(2, 'workflowRole.coding.reviewerSpec', context),
  'status.coding.coderV1': (_args, context) => numberedProviderStepStatus(3, 'workflowRole.coding.coderV1', context),
  'status.coding.reviewerCode': (_args, context) => numberedProviderStepStatus(4, 'workflowRole.coding.reviewerCode', context),
  'status.coding.reviewer2Code': (_args, context) => providerStepStatus('💻', 'workflowRole.coding.reviewer2Code', context),
  'status.coding.testerCases': (_args, context) => numberedProviderStepStatus(5, 'workflowRole.coding.testerCases', context),
  'status.coding.tester2Cases': (_args, context) => providerStepStatus('💻', 'workflowRole.coding.tester2Cases', context),
  'status.coding.coderV2': (_args, context) => numberedProviderStepStatus(6, 'workflowRole.coding.coderV2', context),
  'status.coding.plannerAcceptance': (_args, context) => numberedProviderStepStatus(7, 'workflowRole.coding.plannerAcceptance', context),
  'status.coding.coderFinal': (_args, context) => numberedProviderStepStatus(8, 'workflowRole.coding.coderFinal', context),
  'roundtable.buildPrompt': (args, context) =>
    PROMPTS.roundtable.buildPrompt(
      arg(args, 0),
      numberArg(args, 1),
      arg(args, 2),
      historyArg(args, 3),
      args[4] !== undefined ? numberArg(args, 4) : undefined,
      args[5] !== undefined ? numberArg(args, 5) : undefined,
      context.provider,
    ),
  'roundtable.summary': (args, context) =>
    PROMPTS.roundtable.summary(arg(args, 0), historyArg(args, 1), context.provider),
  'label.roundtable.round': (args, context) =>
    translate('workflowRole.roundtable.round', context, { round: numberArg(args, 0) }),
  'label.roundtable.summary': (_args, context) => roleLabel('workflowRole.roundtable.summary', context),
  'status.roundtable.speaker': (args, context) => {
    const round = numberArg(args, 0);
    const phase = args[1] !== undefined ? numberArg(args, 1) : round;
    const phaseKey = ROUNDTABLE_PHASE_KEYS[phase - 1] ?? ROUNDTABLE_PHASE_KEYS[0];
    return translate('workflowStatus.roundtableSpeaker', context, {
      round,
      phase: roleLabel(phaseKey, context),
      provider: providerName(context.provider),
    });
  },
  'status.roundtable.summary': (_args, context) => providerStepStatus('🔄', 'workflowRole.roundtable.summary', context),
};

export function hasPromptBuilder(key: string): boolean {
  return key in promptBuilders;
}

export function renderRegisteredTemplate(
  template: TextTemplate,
  args: PromptBuilderArg[],
  context: PromptBuilderContext,
): string {
  if (typeof template === 'string') return template;
  return renderRegisteredPrompt({ builder: template.builder, args: template.args ?? [] }, args, context);
}

const ZH_TW_TO_CN_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['使用者問了', '用户问了'],
  ['實作計畫', '实现计划'],
  ['實作代碼', '实现代码'],
  ['軟體架構規劃師', '软件架构规划师'],
  ['資深工程師', '资深工程师'],
  ['測試工程師', '测试工程师'],
  ['技術審查者', '技术审查者'],
  ['驗收測試', '验收测试'],
  ['驗收通過', '验收通过'],
  ['最終版代碼', '最终版代码'],
  ['程式碼品質', '代码质量'],
  ['效能問題', '性能问题'],
  ['安全性問題', '安全性问题'],
  ['資源洩漏', '资源泄漏'],
  ['邊界溢位', '边界溢出'],
  ['邊界條件', '边界条件'],
  ['偽代碼', '伪代码'],
  ['關鍵演算法', '关键算法'],
  ['檔案結構', '文件结构'],
  ['模組', '模块'],
  ['職責', '职责'],
  ['介面定義', '接口定义'],
  ['技術選型', '技术选型'],
  ['併發', '并发'],
  ['狀態', '状态'],
  ['異常輸入', '异常输入'],
  ['嚴重程度', '严重程度'],
  ['簡短註解', '简短注释'],
  ['審查意見', '审查意见'],
  ['測試報告', '测试报告'],
  ['測試案例', '测试用例'],
  ['邏輯漏洞', '逻辑漏洞'],
  ['邏輯錯誤', '逻辑错误'],
  ['邏輯強度', '逻辑强度'],
  ['邏輯推演', '逻辑推演'],
  ['辯證螺旋', '辩证螺旋'],
  ['辯論記錄', '辩论记录'],
  ['開場立論', '开场立论'],
  ['交叉質疑', '交叉质疑'],
  ['攻防深化', '攻防深化'],
  ['核心收斂', '核心收敛'],
  ['真理浮現', '真理浮现'],
  ['最終輪', '最终轮'],
  ['最終總結主持人', '最终总结主持人'],
  ['最終建議方案', '最终建议方案'],
  ['優先執行步驟', '优先执行步骤'],
  ['待驗證假設', '待验证假设'],
  ['圓桌討論', '圆桌讨论'],
  ['討論記錄', '讨论记录'],
  ['可直接落地', '可直接落地'],
  ['權衡判斷', '权衡判断'],
  ['共識', '共识'],
  ['分歧', '分歧'],
  ['論點', '论点'],
  ['論據', '论据'],
  ['觀點', '观点'],
  ['立場', '立场'],
  ['反駁', '反驳'],
  ['贊同', '赞同'],
  ['弱點', '弱点'],
  ['盲點', '盲点'],
  ['優缺點', '优缺点'],
  ['判官', '裁判'],
  ['評析', '评析'],
  ['評論', '评论'],
  ['總結', '总结'],
  ['審查', '审查'],
  ['最終', '最终'],
  ['問題', '问题'],
  ['議題', '议题'],
  ['討論', '讨论'],
  ['辯論', '辩论'],
  ['辯證', '辩证'],
  ['輪流發言', '轮流发言'],
  ['精煉', '精炼'],
  ['闘述', '阐述'],
  ['準確', '准确'],
  ['條理', '条理'],
  ['關鍵', '关键'],
  ['數據', '数据'],
  ['邊界', '边界'],
  ['條件', '条件'],
  ['避免', '避免'],
  ['湊字', '凑字'],
  ['建議', '建议'],
  ['約', '约'],
  ['複雜度', '复杂度'],
  ['適當詳略', '适当详略'],
  ['對比', '对比'],
  ['差異', '差异'],
  ['遺漏', '遗漏'],
  ['錯誤', '错误'],
  ['補充', '补充'],
  ['提煉', '提炼'],
  ['去蕪存菁', '去芜存菁'],
  ['給出', '给出'],
  ['這', '这'],
  ['請', '请'],
  ['為', '为'],
  ['與', '与'],
  ['並', '并'],
  ['從', '从'],
  ['對', '对'],
  ['點', '点'],
  ['誰', '谁'],
  ['說', '说'],
  ['該', '该'],
  ['讓', '让'],
  ['們', '们'],
  ['個', '个'],
  ['實', '实'],
  ['現', '现'],
  ['無', '无'],
  ['間', '间'],
  ['內', '内'],
  ['容', '容'],
  ['過', '过'],
  ['長', '长'],
  ['應', '应'],
  ['該', '该'],
  ['輪', '轮'],
  ['第', '第'],
  ['後', '后'],
  ['來', '来'],
  ['還', '还'],
  ['沒', '没'],
  ['會', '会'],
  ['樣', '样'],
  ['裡', '里'],
  ['邊', '边'],
  ['頭', '头'],
  ['體', '体'],
  ['確', '确'],
  ['認', '认'],
  ['補', '补'],
  ['選', '选'],
  ['擇', '择'],
  ['進', '进'],
  ['寫', '写'],
  ['讀', '读'],
  ['問', '问'],
  ['題', '题'],
  ['結', '结'],
  ['論', '论'],
  ['義', '义'],
  ['區', '区'],
  ['別', '别'],
  ['隱', '隐'],
  ['視', '视'],
  ['覺', '觉'],
  ['開', '开'],
  ['場', '场'],
  ['獨', '独'],
  ['強', '强'],
  ['迴', '回'],
  ['坦', '坦'],
  ['誠', '诚'],
  ['變', '变'],
  ['化', '化'],
  ['歷', '历'],
  ['經', '经'],
  ['過', '过'],
  ['組', '组'],
  ['綜', '综'],
  ['較', '较'],
  ['數', '数'],
  ['據', '据'],
  ['構', '构'],
  ['設', '设'],
  ['計', '计'],
  ['規', '规'],
  ['劃', '划'],
  ['碼', '码'],
  ['測', '测'],
  ['試', '试'],
  ['驗', '验'],
  ['終', '终'],
  ['檔', '档'],
  ['類', '类'],
  ['處', '处'],
  ['調', '调'],
  ['整', '整'],
  ['範', '范'],
  ['圍', '围'],
  ['份', '份'],
  ['記', '记'],
  ['錄', '录'],
  ['專', '专'],
  ['業', '业'],
  ['斷', '断'],
  ['標', '标'],
  ['準', '准'],
  ['須', '须'],
  ['詳', '详'],
  ['細', '细'],
  ['聯', '联'],
  ['繫', '系'],
  ['產', '产'],
  ['釋', '释'],
  ['質', '质'],
  ['疑', '疑'],
  ['襲', '袭'],
  ['擊', '击'],
  ['承', '承'],
  ['跳', '跳'],
  ['盤', '盘'],
  ['設', '设'],
  ['沖', '冲'],
  ['衝', '冲'],
  ['針', '针'],
  ['具', '具'],
  ['轉', '转'],
  ['換', '换'],
  ['顯', '显'],
  ['示', '示'],
  ['發', '发'],
  ['展', '展'],
  ['現', '现'],
  ['僅', '仅'],
  ['雖', '虽'],
  ['然', '然'],
  ['卻', '却'],
  ['雙', '双'],
  ['兩', '两'],
  ['幾', '几'],
  ['條', '条'],
  ['項', '项'],
  ['舉', '举'],
  ['關', '关'],
  ['節', '节'],
  ['導', '导'],
  ['帶', '带'],
  ['動', '动'],
  ['時', '时'],
  ['機', '机'],
  ['運', '运'],
  ['達', '达'],
  ['獲', '获'],
  ['維', '维'],
  ['護', '护'],
  ['備', '备'],
  ['註', '注'],
  ['齊', '齐'],
  ['篇', '篇'],
  ['幅', '幅'],
  ['省', '省'],
  ['略', '略'],
  ['單', '单'],
  ['語', '语'],
  ['氣', '气'],
];

function convertWrapperToZhCn(template: string, protectedValues: string[]): string {
  const placeholders: Array<{ token: string; value: string }> = [];
  let masked = template;
  const uniqueValues = [...new Set(protectedValues.filter((v) => v.length > 0))].sort((a, b) => b.length - a.length);
  uniqueValues.forEach((value, index) => {
    if (!masked.includes(value)) return;
    const token = `\uE000MAC_KEEP_${index}\uE001`;
    masked = masked.split(value).join(token);
    placeholders.push({ token, value });
  });
  for (const [trad, simp] of ZH_TW_TO_CN_PAIRS) {
    if (masked.includes(trad)) masked = masked.split(trad).join(simp);
  }
  for (const { token, value } of placeholders) {
    masked = masked.split(token).join(value);
  }
  return masked;
}

function localizeWorkflowPrompt(prompt: string, args: PromptBuilderArg[], context: PromptBuilderContext): string {
  if (uiLocale(context) !== 'zh-CN') return prompt;
  const protectedValues: string[] = [];
  for (const item of args) {
    if (typeof item === 'string') {
      protectedValues.push(item);
    } else if (Array.isArray(item)) {
      for (const entry of item) {
        if (typeof entry.text === 'string') protectedValues.push(entry.text);
        if (typeof entry.name === 'string') protectedValues.push(entry.name);
      }
    }
  }
  return convertWrapperToZhCn(prompt, protectedValues);
}

export function renderRegisteredPrompt(
  prompt: { builder: string; args: PromptArg[] },
  args: PromptBuilderArg[],
  context: PromptBuilderContext,
): string {
  const builder = promptBuilders[prompt.builder];
  if (!builder) throw new Error(`Unknown prompt builder: ${prompt.builder}`);
  const rendered = builder(args, context);
  if (prompt.builder.startsWith('label.') || prompt.builder.startsWith('status.') || prompt.builder === 'free.input') {
    return rendered;
  }
  return localizeWorkflowPrompt(rendered, args, context);
}

function normalize(value: string, mode?: 'trim' | 'lower' | 'whitespace'): string {
  if (mode === 'trim') return value.trim();
  if (mode === 'lower') return value.toLowerCase();
  if (mode === 'whitespace') return value.replace(/\s+/g, ' ').trim();
  return value;
}

function tokenJaccard(left: string, right: string): number {
  const leftTokens = new Set(left.toLowerCase().split(/\s+/).filter(Boolean));
  const rightTokens = new Set(right.toLowerCase().split(/\s+/).filter(Boolean));
  if (leftTokens.size === 0 && rightTokens.size === 0) return 1;
  const intersection = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const union = new Set([...leftTokens, ...rightTokens]).size;
  return union === 0 ? 0 : intersection / union;
}

export const textConditionEvaluators: Record<string, TextConditionEvaluator> = {
  always: () => true,
  textIncludes: (condition, context) => {
    if (condition.type !== 'textIncludes') return false;
    const haystack = context.resolveTextRef(condition.ref);
    if (condition.caseSensitive) return haystack.includes(condition.value);
    return haystack.toLowerCase().includes(condition.value.toLowerCase());
  },
  regex: (condition, context) => {
    if (condition.type !== 'regex') return false;
    return new RegExp(condition.pattern, condition.flags).test(context.resolveTextRef(condition.ref));
  },
  equals: (condition, context) => {
    if (condition.type !== 'equals') return false;
    const left = normalize(context.resolveTextRef(condition.left), condition.normalize);
    const right = normalize(context.resolveTextRef(condition.right), condition.normalize);
    return left === right;
  },
  similarityAtLeast: (condition, context) => {
    if (condition.type !== 'similarityAtLeast') return false;
    const left = context.resolveTextRef(condition.left);
    const right = context.resolveTextRef(condition.right);
    return tokenJaccard(left, right) >= condition.threshold;
  },
  all: (condition, context) => {
    if (condition.type !== 'all') return false;
    return condition.conditions.every((child) => evaluateTextCondition(child, context));
  },
  any: (condition, context) => {
    if (condition.type !== 'any') return false;
    return condition.conditions.some((child) => evaluateTextCondition(child, context));
  },
  not: (condition, context) => {
    if (condition.type !== 'not') return false;
    return !evaluateTextCondition(condition.condition, context);
  },
};

export function hasTextConditionEvaluator(type: string): boolean {
  return type in textConditionEvaluators;
}

export function evaluateTextCondition(condition: TextCondition, context: TextResolverContext): boolean {
  const evaluator = textConditionEvaluators[condition.type];
  if (!evaluator) throw new Error(`Unknown text condition: ${condition.type}`);
  return evaluator(condition, context);
}
