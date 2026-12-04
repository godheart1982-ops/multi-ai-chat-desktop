import type { AIProvider } from '../../shared/types';
import {
  ALL_AI_PROVIDERS,
  DEFAULT_FREE_TARGET_PROVIDERS,
  DEFAULT_ROUNDTABLE_ROUNDS,
  MIN_ACTIVE_PROVIDERS,
  type RoundtableRoundCount,
} from '../../shared/constants';
import { DEFAULT_COLUMN_WIDTHS, type ColumnWidths, clampColumnWidths } from './dockLayout';
import { DEFAULT_FOCUS_PANE_WIDTH, clampFocusPaneWidth } from './focusLayout';
import {
  DEFAULT_SLOT_ASSIGNMENT,
  SLOT_IDS,
  type SlotAssignment,
  normalizeSlotAssignment,
} from './slotAssignment';
import {
  keepModeRolesWithinProviders,
  type ModeRoleAssignments,
  migrateLegacyModeRoleAssignments,
  normalizeModeRoleAssignments,
} from './modeRoleAssignment';
import { isSnapshotRedactionTier, type SnapshotRedactionTier } from '../workflow/snapshot/types';
import { defaultPresentation, normalizePresentation, type PresentationByProvider } from './presentation';
import {
  normalizeLanguageSetting,
  normalizeResponseLanguageSetting,
  type LanguageSetting,
  type ResponseLanguageSetting,
} from '../i18n/resolve';

export interface AppSettings {
  settingsSchemaVersion: number;
  language: LanguageSetting;
  responseLanguage: ResponseLanguageSetting;
  theme: 'light' | 'dark' | 'ai-sister' | 'system';
  fontSize: number;
  layoutMode: 'focus';
  focusPaneWidth: number;
  columnWidths: ColumnWidths;
  slotAssignment: SlotAssignment;
  modeRoles: ModeRoleAssignments;
  roundtableRounds: RoundtableRoundCount;
  activeProviders: AIProvider[];
  openProviders: AIProvider[];
  adapterBaseUrl: string;
  updaterChannel: string;
  portable: boolean;
  telemetry: 'none';
  snapshotPersistence: boolean;
  snapshotRedactionTier: SnapshotRedactionTier;
  presentation: PresentationByProvider;
}

const LEGACY_PROVIDERS = [...DEFAULT_FREE_TARGET_PROVIDERS, 'meta'] as const satisfies readonly AIProvider[];
export const SETTINGS_SCHEMA_VERSION = 3;
const LEGACY_MODE_ROLE_MIGRATION_VERSION = 1;

export function activeProvidersForStandby(value: unknown, useKimi = false): AIProvider[] {
  const standby = LEGACY_PROVIDERS.find((provider) => provider === value && (!useKimi || provider !== 'claude')) ?? 'meta';
  return LEGACY_PROVIDERS.filter((provider) => provider !== standby)
    .map((provider) => useKimi && provider === 'claude' ? 'kimi' : provider);
}

function normalizeActiveProviders(value: unknown, standbyProvider: unknown, useKimi: boolean): AIProvider[] {
  if (Array.isArray(value) && value.length >= MIN_ACTIVE_PROVIDERS && value.length <= ALL_AI_PROVIDERS.length) {
    const providers = providerList(value);
    if (providers.length === value.length && new Set(providers).size === value.length) return providers;
  }
  return activeProvidersForStandby(standbyProvider, useKimi);
}

export function activeProviderReplacements(previous: readonly AIProvider[], next: readonly AIProvider[]): Map<AIProvider, AIProvider> {
  const added = next.filter((provider) => !previous.includes(provider));
  return new Map(previous.filter((provider) => !next.includes(provider)).map((provider, index) => [provider, added[index]]));
}

export function defaultSettings(): AppSettings {
  return {
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
    language: 'system',
    responseLanguage: 'auto',
    theme: 'light',
    fontSize: DEFAULT_FONT_SIZE,
    layoutMode: 'focus',
    focusPaneWidth: DEFAULT_FOCUS_PANE_WIDTH,
    columnWidths: { ...DEFAULT_COLUMN_WIDTHS },
    slotAssignment: { ...DEFAULT_SLOT_ASSIGNMENT },
    modeRoles: normalizeModeRoleAssignments(undefined),
    roundtableRounds: DEFAULT_ROUNDTABLE_ROUNDS,
    activeProviders: [...DEFAULT_FREE_TARGET_PROVIDERS],
    openProviders: [],
    adapterBaseUrl: '',
    updaterChannel: 'stable',
    portable: false,
    telemetry: 'none',
    snapshotPersistence: false,
    snapshotRedactionTier: 'metadata-only',
    presentation: defaultPresentation(),
  };
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function providerList(value: unknown): AIProvider[] {
  if (!Array.isArray(value)) return [];
  return value.filter((provider): provider is AIProvider => ALL_AI_PROVIDERS.includes(provider));
}

function snapshotRedactionTier(value: unknown, fallback: SnapshotRedactionTier): SnapshotRedactionTier {
  return isSnapshotRedactionTier(value) ? value : fallback;
}

function roundtableRoundsValue(value: unknown): RoundtableRoundCount {
  return value === 2 || value === 3 || value === 4 || value === 5 ? value : DEFAULT_ROUNDTABLE_ROUNDS;
}

function theme(value: unknown, fallback: AppSettings['theme']): AppSettings['theme'] {
  return value === 'light' || value === 'dark' || value === 'ai-sister' || value === 'system' ? value : fallback;
}

// 「跟隨系統」只有在系統本身是深色時才套用深色；AI-Sister 主題一律深色。
export function resolvesToDarkTheme(theme: AppSettings['theme'], prefersDark: boolean): boolean {
  return theme === 'dark' || theme === 'ai-sister' || (theme === 'system' && prefersDark);
}

export const DEFAULT_FONT_SIZE = 16;
// 下限 10px，避免 UI 縮到無法操作。
export const MIN_FONT_SIZE = 10;
// 上限 28px：再大就會讓工具列與對話區在一般視窗寬度下擠到無法操作；
// 設定值與舊存檔都會被夾回這個範圍。
export const MAX_FONT_SIZE = 28;

function fontSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < MIN_FONT_SIZE) return DEFAULT_FONT_SIZE;
  return Math.min(value, MAX_FONT_SIZE);
}

function columnWidths(value: unknown, fallback: ColumnWidths): ColumnWidths {
  if (!value || typeof value !== 'object') return { ...fallback };
  const input = value as Partial<Record<keyof ColumnWidths, unknown>>;
  return clampColumnWidths(
    {
      left: typeof input.left === 'number' ? input.left : fallback.left,
      right: typeof input.right === 'number' ? input.right : fallback.right,
    },
    1400,
  );
}

function legacyFocusPaneWidth(value: unknown): number | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const input = value as Partial<Record<keyof ColumnWidths, unknown>>;
  return typeof input.left === 'number' ? input.left : undefined;
}

function focusPaneWidth(value: unknown, legacyColumnWidths: unknown, fallback: number): number {
  const candidate = typeof value === 'number' ? value : legacyFocusPaneWidth(legacyColumnWidths) ?? fallback;
  return clampFocusPaneWidth(candidate, 1400);
}

export function normalizeSettings(value: unknown): AppSettings {
  const defaults = defaultSettings();
  if (!value || typeof value !== 'object') return defaults;
  const input = value as Partial<Record<keyof AppSettings | 'standbyProvider' | 'useKimi', unknown>>;
  const normalizedColumnWidths = columnWidths(input.columnWidths, defaults.columnWidths);
  const storedSchemaVersion =
    typeof input.settingsSchemaVersion === 'number' &&
    Number.isInteger(input.settingsSchemaVersion) &&
    input.settingsSchemaVersion >= 0
      ? input.settingsSchemaVersion
      : 0;
  const activeProviders = normalizeActiveProviders(input.activeProviders, input.standbyProvider, input.useKimi === true);
  const inactiveProviders = ALL_AI_PROVIDERS.filter((provider) => !activeProviders.includes(provider));
  const normalizedModeRoles =
    storedSchemaVersion < LEGACY_MODE_ROLE_MIGRATION_VERSION
      ? migrateLegacyModeRoleAssignments(input.modeRoles, defaults.modeRoles)
      : normalizeModeRoleAssignments(input.modeRoles, defaults.modeRoles);
  const lineupPresentation = Object.fromEntries(
    ALL_AI_PROVIDERS.map((provider) => [provider, activeProviders.includes(provider) ? 'side' : 'chip']),
  ) as PresentationByProvider;
  const presentationInput = input.presentation && typeof input.presentation === 'object'
    ? {
        ...(input.presentation as Record<string, unknown>),
        ...Object.fromEntries(inactiveProviders.map((provider) => [provider, 'chip'])),
      }
    : input.presentation;
  const normalizedPresentation = normalizePresentation(presentationInput, lineupPresentation);

  return {
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
    language: normalizeLanguageSetting(input.language),
    responseLanguage: normalizeResponseLanguageSetting(input.responseLanguage),
    theme: theme(input.theme, defaults.theme),
    fontSize: fontSize(input.fontSize),
    layoutMode: 'focus',
    focusPaneWidth: focusPaneWidth(input.focusPaneWidth, input.columnWidths, defaults.focusPaneWidth),
    columnWidths: normalizedColumnWidths,
    slotAssignment: normalizeSlotAssignment(input.slotAssignment, defaults.slotAssignment),
    modeRoles: keepModeRolesWithinProviders(normalizedModeRoles, activeProviders),
    roundtableRounds: roundtableRoundsValue(input.roundtableRounds),
    activeProviders,
    openProviders: Array.from(new Set(providerList(input.openProviders))).filter((provider) => activeProviders.includes(provider)),
    adapterBaseUrl: stringValue(input.adapterBaseUrl, defaults.adapterBaseUrl),
    updaterChannel: stringValue(input.updaterChannel, defaults.updaterChannel),
    portable: input.portable === true,
    telemetry: 'none',
    snapshotPersistence: input.snapshotPersistence === true,
    snapshotRedactionTier: snapshotRedactionTier(input.snapshotRedactionTier, defaults.snapshotRedactionTier),
    presentation: normalizedPresentation,
  };
}

export function mergeSettings(loaded: unknown, patch: Partial<AppSettings>): AppSettings {
  return normalizeSettings({
    ...normalizeSettings(loaded),
    ...patch,
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
  });
}

export function slotProviders(assignment: SlotAssignment, side: 'left' | 'right'): AIProvider[] {
  const slots = side === 'left' ? SLOT_IDS.slice(0, 2) : SLOT_IDS.slice(2);
  return slots.map((slot) => assignment[slot]);
}
