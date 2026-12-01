import type {
  AIProvider,
  BrainstormRoles,
  ChatMode,
  CodingRoles,
  ConsultRoles,
  DebateRoles,
  RoundtableRoles,
  WorkflowPresetId,
} from '../../shared/types';
import {
  AI_PROVIDERS,
  DEFAULT_BRAINSTORM_ROLES,
  DEFAULT_CODING_ROLES,
  DEFAULT_CONSULT_ROLES,
  DEFAULT_DEBATE_ROLES,
  DEFAULT_ROUNDTABLE_ROLES,
} from '../../shared/constants';
import type { I18nKey } from '../i18n/keys';

// Per-mode role→provider assignments the user can customize in Settings.
// Roles may reuse the same provider (e.g. a two-AI debate) — the runtime
// preflight (parallelAliases) rejects only the parallel-role collisions.
export interface ModeRoleAssignments {
  debate: DebateRoles;
  consult: ConsultRoles;
  coding: CodingRoles;
  roundtable: RoundtableRoles;
  brainstorm: BrainstormRoles;
}

export const DEFAULT_MODE_ROLE_ASSIGNMENTS: ModeRoleAssignments = {
  debate: { ...DEFAULT_DEBATE_ROLES },
  consult: { ...DEFAULT_CONSULT_ROLES },
  coding: { ...DEFAULT_CODING_ROLES },
  roundtable: { ...DEFAULT_ROUNDTABLE_ROLES },
  brainstorm: { ...DEFAULT_BRAINSTORM_ROLES },
};

// v1.7-v1.8 duplicated one provider in each setup to keep Grok optional. This
// table is consumed only by the versioned, one-time settings migration below.
const LEGACY_THREE_PROVIDER_DEFAULTS: ModeRoleAssignments = {
  debate: { pro: 'chatgpt', con: 'claude', judge: 'gemini', summary: 'gemini' },
  consult: { first: 'chatgpt', second: 'gemini', reviewer: 'claude', summary: 'gemini' },
  coding: { planner: 'gemini', reviewer: 'chatgpt', coder: 'claude', tester: 'chatgpt' },
  roundtable: { first: 'claude', second: 'gemini', third: 'chatgpt', fourth: 'claude' },
  brainstorm: { first: 'claude', second: 'gemini', third: 'chatgpt', fourth: 'claude' },
};

// Role keys per mode, in execution order — drives the Settings UI rows.
export const MODE_ROLE_FIELDS = {
  debate: ['pro', 'con', 'judge', 'summary'],
  consult: ['first', 'second', 'reviewer', 'summary'],
  coding: ['planner', 'reviewer', 'coder', 'tester'],
  roundtable: ['first', 'second', 'third', 'fourth'],
  brainstorm: ['first', 'second', 'third', 'fourth'],
} as const satisfies Record<keyof ModeRoleAssignments, readonly string[]>;

export const CONSULT_INITIAL_ROLE_KEYS = ['first', 'second', 'third', 'fourth'] as const;
export type ConsultInitialCount = 2 | 3 | 4;

export const ROUNDTABLE_SEAT_ROLE_KEYS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'] as const;
export type RoundtableSeatCount = 2 | 3 | 4 | 5 | 6;

export function consultInitialCount(roles: ConsultRoles): ConsultInitialCount {
  if (roles.third && roles.fourth) return 4;
  if (roles.third) return 3;
  return 2;
}

export function consultHasReviewer(roles: ConsultRoles): boolean {
  return roles.reviewer !== undefined;
}

export function roundtableSeatCount(roles: RoundtableRoles): RoundtableSeatCount {
  if (roles.third && roles.fourth && roles.fifth && roles.sixth) return 6;
  if (roles.third && roles.fourth && roles.fifth) return 5;
  if (roles.third && roles.fourth) return 4;
  if (roles.third) return 3;
  return 2;
}

export function roundtableHasSummary(roles: RoundtableRoles): boolean {
  return roles.summary !== undefined;
}

export function brainstormSeatCount(roles: BrainstormRoles): RoundtableSeatCount {
  if (roles.third && roles.fourth && roles.fifth && roles.sixth) return 6;
  if (roles.third && roles.fourth && roles.fifth) return 5;
  if (roles.third && roles.fourth) return 4;
  if (roles.third) return 3;
  return 2;
}

export function brainstormHasSummary(roles: BrainstormRoles): boolean {
  return roles.summary !== undefined;
}

export function debateHasPro2(roles: DebateRoles): boolean {
  return roles.pro2 !== undefined;
}

export function debateHasCon2(roles: DebateRoles): boolean {
  return roles.con2 !== undefined;
}

export function codingHasReviewer2(roles: CodingRoles): boolean {
  return roles.reviewer2 !== undefined;
}

export function codingHasTester2(roles: CodingRoles): boolean {
  return roles.tester2 !== undefined;
}

export function modeRoleFieldsForAssignment(
  mode: keyof ModeRoleAssignments,
  assignments: ModeRoleAssignments,
): readonly string[] {
  if (mode === 'debate') {
    const debate = assignments.debate;
    const fields: string[] = ['pro', 'con'];
    if (debateHasPro2(debate)) fields.push('pro2');
    if (debateHasCon2(debate)) fields.push('con2');
    fields.push('judge', 'summary');
    return fields;
  }
  if (mode === 'consult') {
    const consult = assignments.consult;
    const count = consultInitialCount(consult);
    const fields: string[] = CONSULT_INITIAL_ROLE_KEYS.slice(0, count);
    if (consultHasReviewer(consult)) fields.push('reviewer');
    fields.push('summary');
    return fields;
  }
  if (mode === 'coding') {
    const coding = assignments.coding;
    const fields: string[] = ['planner', 'reviewer'];
    if (codingHasReviewer2(coding)) fields.push('reviewer2');
    fields.push('coder', 'tester');
    if (codingHasTester2(coding)) fields.push('tester2');
    return fields;
  }
  if (mode === 'roundtable') {
    const roundtable = assignments.roundtable;
    const count = roundtableSeatCount(roundtable);
    const fields: string[] = ROUNDTABLE_SEAT_ROLE_KEYS.slice(0, count);
    if (roundtableHasSummary(roundtable)) fields.push('summary');
    return fields;
  }
  if (mode === 'brainstorm') {
    const brainstorm = assignments.brainstorm;
    const count = brainstormSeatCount(brainstorm);
    const fields: string[] = ROUNDTABLE_SEAT_ROLE_KEYS.slice(0, count);
    if (brainstormHasSummary(brainstorm)) fields.push('summary');
    return fields;
  }
  return MODE_ROLE_FIELDS[mode];
}

export function providerRoleLabelsForMode(
  mode: ChatMode,
  presetId: WorkflowPresetId | undefined,
  assignments: ModeRoleAssignments,
  translate: (key: I18nKey) => string,
): Partial<Record<AIProvider, string>> {
  const roleMode: keyof ModeRoleAssignments | undefined =
    presetId === 'brainstorm'
      ? 'brainstorm'
      : mode === 'free'
        ? undefined
        : mode;
  if (!roleMode) return {};

  const roles = assignments[roleMode] as unknown as Record<string, AIProvider>;
  const labelsByProvider: Partial<Record<AIProvider, string[]>> = {};
  for (const role of modeRoleFieldsForAssignment(roleMode, assignments)) {
    const provider = roles[role];
    const labelKey = MODE_ROLE_LABEL_KEYS[roleMode][role];
    if (!provider || !labelKey) continue;
    const list = labelsByProvider[provider] ?? [];
    list.push(translate(labelKey));
    labelsByProvider[provider] = list;
  }

  const out: Partial<Record<AIProvider, string>> = {};
  for (const [provider, labels] of Object.entries(labelsByProvider) as [AIProvider, string[]][]) {
    if (labels.length > 0) out[provider] = labels.join(' · ');
  }
  return out;
}

export function setConsultInitialCount(
  assignments: ModeRoleAssignments,
  count: ConsultInitialCount,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.consult;
  const next: ConsultRoles = {
    first: current.first,
    second: current.second,
    ...(current.reviewer ? { reviewer: current.reviewer } : {}),
    summary: current.summary,
  };
  const usedInitial = new Set<AIProvider>([next.first, next.second]);
  const pickNext = (existing?: AIProvider): AIProvider => {
    if (existing && availableProviders.includes(existing) && !usedInitial.has(existing)) {
      usedInitial.add(existing);
      return existing;
    }
    const chosen = availableProviders.find((provider) => !usedInitial.has(provider)) ?? availableProviders[0] ?? next.first;
    usedInitial.add(chosen);
    return chosen;
  };
  if (count >= 3) next.third = pickNext(current.third);
  if (count >= 4) next.fourth = pickNext(current.fourth);
  return { ...assignments, consult: next };
}

export function setRoundtableSeatCount(
  assignments: ModeRoleAssignments,
  count: RoundtableSeatCount,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.roundtable;
  const next: RoundtableRoles = {
    first: current.first,
    second: current.second,
    ...(current.summary ? { summary: current.summary } : {}),
  };
  const used = new Set<AIProvider>([next.first, next.second]);
  const pickNext = (existing?: AIProvider): AIProvider => {
    if (existing && availableProviders.includes(existing) && !used.has(existing)) {
      used.add(existing);
      return existing;
    }
    const chosen = availableProviders.find((provider) => !used.has(provider)) ?? availableProviders[0] ?? next.first;
    used.add(chosen);
    return chosen;
  };
  if (count >= 3) next.third = pickNext(current.third);
  if (count >= 4) next.fourth = pickNext(current.fourth);
  if (count >= 5) next.fifth = pickNext(current.fifth);
  if (count >= 6) next.sixth = pickNext(current.sixth);
  return { ...assignments, roundtable: next };
}

export function setBrainstormSeatCount(
  assignments: ModeRoleAssignments,
  count: RoundtableSeatCount,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.brainstorm;
  const next: BrainstormRoles = {
    first: current.first,
    second: current.second,
  };
  const used = new Set<AIProvider>([next.first, next.second]);
  const pickNext = (existing?: AIProvider): AIProvider => {
    if (existing && availableProviders.includes(existing) && !used.has(existing)) {
      used.add(existing);
      return existing;
    }
    const chosen = availableProviders.find((provider) => !used.has(provider)) ?? availableProviders[0] ?? next.first;
    used.add(chosen);
    return chosen;
  };
  if (count >= 3) next.third = pickNext(current.third);
  if (count >= 4) next.fourth = pickNext(current.fourth);
  if (count >= 5) next.fifth = pickNext(current.fifth);
  if (count >= 6) next.sixth = pickNext(current.sixth);
  if (current.summary && availableProviders.includes(current.summary)) {
    next.summary = current.summary;
  }
  return { ...assignments, brainstorm: next };
}

export function setBrainstormIncludeSummary(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.brainstorm;
  if (include) {
    if (current.summary && availableProviders.includes(current.summary)) return assignments;
    const fallback = availableProviders.includes('chatgpt') ? 'chatgpt' : (availableProviders[0] ?? current.first);
    return { ...assignments, brainstorm: { ...current, summary: fallback } };
  }
  const rest = { ...current };
  delete rest.summary;
  return { ...assignments, brainstorm: rest };
}

export function setRoundtableIncludeSummary(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.roundtable;
  if (include) {
    if (current.summary && availableProviders.includes(current.summary)) return assignments;
    const fallback = availableProviders.includes('gemini') ? 'gemini' : (availableProviders[0] ?? current.first);
    return { ...assignments, roundtable: { ...current, summary: fallback } };
  }
  const rest = { ...current };
  delete rest.summary;
  return { ...assignments, roundtable: rest };
}

export function setConsultIncludeReviewer(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.consult;
  if (include) {
    if (current.reviewer && availableProviders.includes(current.reviewer)) return assignments;
    const fallback = availableProviders.find((provider) => provider !== current.summary) ?? availableProviders[0] ?? current.first;
    return { ...assignments, consult: { ...current, reviewer: fallback } };
  }
  const rest = { ...current };
  delete rest.reviewer;
  return { ...assignments, consult: rest };
}

function pickUnusedProvider(
  used: ReadonlyArray<AIProvider | undefined>,
  availableProviders: readonly AIProvider[],
  fallback: AIProvider,
): AIProvider {
  const usedSet = new Set(used.filter((p): p is AIProvider => Boolean(p)));
  return availableProviders.find((provider) => !usedSet.has(provider)) ?? availableProviders[0] ?? fallback;
}

export function setDebateIncludePro2(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.debate;
  if (include) {
    if (current.pro2 && availableProviders.includes(current.pro2)) return assignments;
    const chosen = pickUnusedProvider(
      [current.pro, current.con, current.con2, current.judge, current.summary],
      availableProviders,
      current.pro,
    );
    return { ...assignments, debate: { ...current, pro2: chosen } };
  }
  const rest = { ...current };
  delete rest.pro2;
  return { ...assignments, debate: rest };
}

export function setDebateIncludeCon2(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.debate;
  if (include) {
    if (current.con2 && availableProviders.includes(current.con2)) return assignments;
    const chosen = pickUnusedProvider(
      [current.pro, current.con, current.pro2, current.judge, current.summary],
      availableProviders,
      current.con,
    );
    return { ...assignments, debate: { ...current, con2: chosen } };
  }
  const rest = { ...current };
  delete rest.con2;
  return { ...assignments, debate: rest };
}

export function setCodingIncludeReviewer2(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.coding;
  if (include) {
    if (current.reviewer2 && availableProviders.includes(current.reviewer2)) return assignments;
    const chosen = pickUnusedProvider(
      [current.planner, current.reviewer, current.coder, current.tester, current.tester2],
      availableProviders,
      current.reviewer,
    );
    return { ...assignments, coding: { ...current, reviewer2: chosen } };
  }
  const rest = { ...current };
  delete rest.reviewer2;
  return { ...assignments, coding: rest };
}

export function setCodingIncludeTester2(
  assignments: ModeRoleAssignments,
  include: boolean,
  availableProviders: readonly AIProvider[],
): ModeRoleAssignments {
  const current = assignments.coding;
  if (include) {
    if (current.tester2 && availableProviders.includes(current.tester2)) return assignments;
    const chosen = pickUnusedProvider(
      [current.planner, current.reviewer, current.reviewer2, current.coder, current.tester],
      availableProviders,
      current.tester,
    );
    return { ...assignments, coding: { ...current, tester2: chosen } };
  }
  const rest = { ...current };
  delete rest.tester2;
  return { ...assignments, coding: rest };
}

export const MODE_ROLE_MODE_LABEL_KEYS: Record<keyof ModeRoleAssignments, I18nKey> = {
  debate: 'preset.debate.displayName',
  consult: 'preset.consult.displayName',
  coding: 'preset.coding.displayName',
  roundtable: 'preset.roundtable.displayName',
  brainstorm: 'preset.brainstorm.displayName',
};

export const MODE_ROLE_LABEL_KEYS: Record<keyof ModeRoleAssignments, Record<string, I18nKey>> = {
  debate: {
    pro: 'workflowRole.debate.pro',
    con: 'workflowRole.debate.con',
    pro2: 'workflowRole.debate.pro2',
    con2: 'workflowRole.debate.con2',
    judge: 'workflowRole.debate.judge',
    summary: 'workflowRole.debate.summary',
  },
  consult: {
    first: 'workflowRole.consult.first',
    second: 'workflowRole.consult.second',
    third: 'workflowRole.consult.third',
    fourth: 'workflowRole.consult.fourth',
    reviewer: 'workflowRole.consult.reviewer',
    summary: 'workflowRole.consult.summary',
  },
  coding: {
    planner: 'settings.modeRoles.coding.planner',
    reviewer: 'settings.modeRoles.coding.reviewer',
    reviewer2: 'settings.modeRoles.coding.reviewer2',
    coder: 'settings.modeRoles.coding.coder',
    tester: 'settings.modeRoles.coding.tester',
    tester2: 'settings.modeRoles.coding.tester2',
  },
  roundtable: {
    first: 'settings.modeRoles.roundtable.first',
    second: 'settings.modeRoles.roundtable.second',
    third: 'settings.modeRoles.roundtable.third',
    fourth: 'settings.modeRoles.roundtable.fourth',
    fifth: 'settings.modeRoles.roundtable.fifth',
    sixth: 'settings.modeRoles.roundtable.sixth',
    summary: 'workflowRole.roundtable.summary',
  },
  brainstorm: {
    first: 'settings.modeRoles.roundtable.first',
    second: 'settings.modeRoles.roundtable.second',
    third: 'settings.modeRoles.roundtable.third',
    fourth: 'settings.modeRoles.roundtable.fourth',
    fifth: 'settings.modeRoles.roundtable.fifth',
    sixth: 'settings.modeRoles.roundtable.sixth',
    summary: 'workflowRole.roundtable.summary',
  },
};

const PROVIDERS = Object.keys(AI_PROVIDERS) as AIProvider[];

function isProvider(value: unknown): value is AIProvider {
  return typeof value === 'string' && PROVIDERS.includes(value as AIProvider);
}

export function normalizeModeRoleAssignments(
  value: unknown,
  fallback: ModeRoleAssignments = DEFAULT_MODE_ROLE_ASSIGNMENTS,
): ModeRoleAssignments {
  const input = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof ModeRoleAssignments, unknown>>;
  const out = {} as Record<keyof ModeRoleAssignments, Record<string, AIProvider>>;

  (Object.keys(MODE_ROLE_FIELDS) as (keyof ModeRoleAssignments)[]).forEach((mode) => {
    const supplied = (input[mode] && typeof input[mode] === 'object' ? input[mode] : {}) as Record<string, unknown>;
    const defaults = fallback[mode] as unknown as Record<string, AIProvider>;
    const next: Record<string, AIProvider> = {};
    if (mode === 'consult') {
      next.first = isProvider(supplied.first) ? supplied.first : defaults.first;
      next.second = isProvider(supplied.second) ? supplied.second : defaults.second;
      if (isProvider(supplied.third)) {
        next.third = supplied.third;
        if (isProvider(supplied.fourth)) next.fourth = supplied.fourth;
      }
      const hasExplicitConsultObject = input.consult !== undefined && typeof input.consult === 'object' && input.consult !== null;
      if (isProvider(supplied.reviewer)) {
        next.reviewer = supplied.reviewer;
      } else if (!hasExplicitConsultObject && defaults.reviewer) {
        next.reviewer = defaults.reviewer;
      } else if (hasExplicitConsultObject && Object.prototype.hasOwnProperty.call(supplied, 'reviewer') && defaults.reviewer) {
        next.reviewer = defaults.reviewer;
      }
      next.summary = isProvider(supplied.summary) ? supplied.summary : defaults.summary;
      out[mode] = next;
      return;
    }
    if (mode === 'roundtable') {
      const hasExplicitRoundtable = input.roundtable !== undefined && typeof input.roundtable === 'object' && input.roundtable !== null;
      next.first = isProvider(supplied.first) ? supplied.first : defaults.first;
      next.second = isProvider(supplied.second) ? supplied.second : defaults.second;
      if (!hasExplicitRoundtable) {
        if (defaults.third) next.third = defaults.third;
        if (defaults.fourth) next.fourth = defaults.fourth;
      } else if (isProvider(supplied.third)) {
        next.third = supplied.third;
        if (isProvider(supplied.fourth)) {
          next.fourth = supplied.fourth;
          if (isProvider(supplied.fifth)) {
            next.fifth = supplied.fifth;
            if (isProvider(supplied.sixth)) next.sixth = supplied.sixth;
          }
        }
      }
      if (isProvider(supplied.summary)) {
        next.summary = supplied.summary;
      }
      out[mode] = next;
      return;
    }
    if (mode === 'debate') {
      next.pro = isProvider(supplied.pro) ? supplied.pro : defaults.pro;
      next.con = isProvider(supplied.con) ? supplied.con : defaults.con;
      if (isProvider(supplied.pro2)) next.pro2 = supplied.pro2;
      if (isProvider(supplied.con2)) next.con2 = supplied.con2;
      next.judge = isProvider(supplied.judge) ? supplied.judge : defaults.judge;
      next.summary = isProvider(supplied.summary) ? supplied.summary : defaults.summary;
      out[mode] = next;
      return;
    }
    if (mode === 'coding') {
      next.planner = isProvider(supplied.planner) ? supplied.planner : defaults.planner;
      next.reviewer = isProvider(supplied.reviewer) ? supplied.reviewer : defaults.reviewer;
      if (isProvider(supplied.reviewer2)) next.reviewer2 = supplied.reviewer2;
      next.coder = isProvider(supplied.coder) ? supplied.coder : defaults.coder;
      next.tester = isProvider(supplied.tester) ? supplied.tester : defaults.tester;
      if (isProvider(supplied.tester2)) next.tester2 = supplied.tester2;
      out[mode] = next;
      return;
    }
    if (mode === 'brainstorm') {
      const hasExplicitBrainstorm =
        input.brainstorm !== undefined && typeof input.brainstorm === 'object' && input.brainstorm !== null;
      next.first = isProvider(supplied.first) ? supplied.first : defaults.first;
      next.second = isProvider(supplied.second) ? supplied.second : defaults.second;
      if (!hasExplicitBrainstorm) {
        if (defaults.third) next.third = defaults.third;
        if (defaults.fourth) next.fourth = defaults.fourth;
      } else if (isProvider(supplied.third)) {
        next.third = supplied.third;
        if (isProvider(supplied.fourth)) {
          next.fourth = supplied.fourth;
          if (isProvider(supplied.fifth)) {
            next.fifth = supplied.fifth;
            if (isProvider(supplied.sixth)) next.sixth = supplied.sixth;
          }
        }
      }
      if (isProvider(supplied.summary)) {
        next.summary = supplied.summary;
      }
      out[mode] = next;
      return;
    }
  });

  return out as unknown as ModeRoleAssignments;
}

export function migrateLegacyModeRoleAssignments(
  value: unknown,
  fallback: ModeRoleAssignments = DEFAULT_MODE_ROLE_ASSIGNMENTS,
): ModeRoleAssignments {
  const migrated = normalizeModeRoleAssignments(value, fallback);
  if (!value || typeof value !== 'object') return migrated;
  const input = value as Partial<Record<keyof ModeRoleAssignments, unknown>>;
  const output = migrated as unknown as Record<keyof ModeRoleAssignments, Record<string, AIProvider>>;

  for (const mode of Object.keys(MODE_ROLE_FIELDS) as (keyof ModeRoleAssignments)[]) {
    if (!input[mode] || typeof input[mode] !== 'object') continue;
    const supplied = input[mode] as Record<string, unknown>;
    const legacyDefaults = LEGACY_THREE_PROVIDER_DEFAULTS[mode] as unknown as Record<string, AIProvider>;
    const isExactLegacyDefault = MODE_ROLE_FIELDS[mode].every((role) => supplied[role] === legacyDefaults[role]);
    if (isExactLegacyDefault) {
      output[mode] = { ...(fallback[mode] as unknown as Record<string, AIProvider>) };
    }
  }

  return migrated;
}

export function assignModeRole(
  assignments: ModeRoleAssignments,
  mode: keyof ModeRoleAssignments,
  role: string,
  provider: AIProvider,
): ModeRoleAssignments {
  return { ...assignments, [mode]: { ...assignments[mode], [role]: provider } };
}

/**
 * Give the newly enabled provider the roles of the provider it replaces.
 */
export function replaceModeRoleProvider(
  assignments: ModeRoleAssignments,
  removed: AIProvider,
  added: AIProvider,
): ModeRoleAssignments {
  const next = {} as Record<keyof ModeRoleAssignments, Record<string, AIProvider>>;

  for (const mode of Object.keys(MODE_ROLE_FIELDS) as (keyof ModeRoleAssignments)[]) {
    const current = assignments[mode] as unknown as Record<string, AIProvider>;
    const fields = modeRoleFieldsForAssignment(mode, assignments);
    next[mode] = Object.fromEntries(
      fields.map((role) => [role, current[role] === removed ? added : current[role]]),
    );
  }

  return next as unknown as ModeRoleAssignments;
}

/** Keep every collaboration role assigned to an enabled provider. */
export function keepModeRolesWithinProviders(
  assignments: ModeRoleAssignments,
  providers: readonly AIProvider[],
): ModeRoleAssignments {
  const allowed = new Set(providers);
  const next = {} as Record<keyof ModeRoleAssignments, Record<string, AIProvider>>;

  for (const mode of Object.keys(MODE_ROLE_FIELDS) as (keyof ModeRoleAssignments)[]) {
    const current = assignments[mode] as unknown as Record<string, AIProvider>;
    const fields = modeRoleFieldsForAssignment(mode, assignments);
    const repaired: Record<string, AIProvider> = {};
    const providersAlreadyAssigned = new Set(
      fields
        .map((role) => current[role])
        .filter((provider) => allowed.has(provider)),
    );
    for (const role of fields) {
      const candidate = current[role];
      if (allowed.has(candidate)) {
        repaired[role] = candidate;
        continue;
      }
      const alreadyUsed = new Set(Object.values(repaired));
      const replacement =
        providers.find((provider) => !providersAlreadyAssigned.has(provider)) ??
        providers.find((provider) => !alreadyUsed.has(provider)) ??
        providers[0];
      repaired[role] = replacement;
      providersAlreadyAssigned.add(replacement);
    }
    next[mode] = repaired;
  }

  return next as unknown as ModeRoleAssignments;
}
