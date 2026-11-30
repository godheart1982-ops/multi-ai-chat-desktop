import type { AIProvider, ChatMode, CodingRoles, ConsultRoles, DebateRoles, RoundtableRoles, WorkflowPresetId } from '../../shared/types';
import {
  AI_PROVIDERS,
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
}

export const DEFAULT_MODE_ROLE_ASSIGNMENTS: ModeRoleAssignments = {
  debate: { ...DEFAULT_DEBATE_ROLES },
  consult: { ...DEFAULT_CONSULT_ROLES },
  coding: { ...DEFAULT_CODING_ROLES },
  roundtable: { ...DEFAULT_ROUNDTABLE_ROLES },
};

// v1.7-v1.8 duplicated one provider in each setup to keep Grok optional. This
// table is consumed only by the versioned, one-time settings migration below.
const LEGACY_THREE_PROVIDER_DEFAULTS: ModeRoleAssignments = {
  debate: { pro: 'chatgpt', con: 'claude', judge: 'gemini', summary: 'gemini' },
  consult: { first: 'chatgpt', second: 'gemini', reviewer: 'claude', summary: 'gemini' },
  coding: { planner: 'gemini', reviewer: 'chatgpt', coder: 'claude', tester: 'chatgpt' },
  roundtable: { first: 'claude', second: 'gemini', third: 'chatgpt', fourth: 'claude' },
};

// Role keys per mode, in execution order — drives the Settings UI rows.
export const MODE_ROLE_FIELDS = {
  debate: ['pro', 'con', 'judge', 'summary'],
  consult: ['first', 'second', 'reviewer', 'summary'],
  coding: ['planner', 'reviewer', 'coder', 'tester'],
  roundtable: ['first', 'second', 'third', 'fourth'],
} as const satisfies Record<keyof ModeRoleAssignments, readonly string[]>;

export const CONSULT_INITIAL_ROLE_KEYS = ['first', 'second', 'third', 'fourth'] as const;
export type ConsultInitialCount = 2 | 3 | 4;

export function consultInitialCount(roles: ConsultRoles): ConsultInitialCount {
  if (roles.third && roles.fourth) return 4;
  if (roles.third) return 3;
  return 2;
}

export function consultHasReviewer(roles: ConsultRoles): boolean {
  return roles.reviewer !== undefined;
}

export function modeRoleFieldsForAssignment(
  mode: keyof ModeRoleAssignments,
  assignments: ModeRoleAssignments,
): readonly string[] {
  if (mode !== 'consult') return MODE_ROLE_FIELDS[mode];
  const consult = assignments.consult;
  const count = consultInitialCount(consult);
  const fields: string[] = CONSULT_INITIAL_ROLE_KEYS.slice(0, count);
  if (consultHasReviewer(consult)) fields.push('reviewer');
  fields.push('summary');
  return fields;
}

export function providerRoleLabelsForMode(
  mode: ChatMode,
  presetId: WorkflowPresetId | undefined,
  assignments: ModeRoleAssignments,
  translate: (key: I18nKey) => string,
): Partial<Record<AIProvider, string>> {
  const roleMode: keyof ModeRoleAssignments | undefined =
    presetId === 'brainstorm'
      ? 'roundtable'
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

export const MODE_ROLE_MODE_LABEL_KEYS: Record<keyof ModeRoleAssignments, I18nKey> = {
  debate: 'preset.debate.displayName',
  consult: 'preset.consult.displayName',
  coding: 'preset.coding.displayName',
  roundtable: 'preset.roundtable.displayName',
};

export const MODE_ROLE_LABEL_KEYS: Record<keyof ModeRoleAssignments, Record<string, I18nKey>> = {
  debate: {
    pro: 'workflowRole.debate.pro',
    con: 'workflowRole.debate.con',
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
    coder: 'settings.modeRoles.coding.coder',
    tester: 'settings.modeRoles.coding.tester',
  },
  roundtable: {
    first: 'settings.modeRoles.roundtable.first',
    second: 'settings.modeRoles.roundtable.second',
    third: 'settings.modeRoles.roundtable.third',
    fourth: 'settings.modeRoles.roundtable.fourth',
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
    for (const role of MODE_ROLE_FIELDS[mode]) {
      next[role] = isProvider(supplied[role]) ? supplied[role] : defaults[role];
    }
    out[mode] = next;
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
