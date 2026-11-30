import { DEFAULT_CONSULT_ROLES } from '../../../shared/constants';
import type { ConsultRoles } from '../../../shared/types';
import { SKIP_RESPONSE } from '../state';
import type { GraphEdge, NodeId, PromptArg, StepNode, TextCondition, WorkflowGraph } from './types';

const ERROR_RESPONSE_PATTERN = '^\\[Error:\\s*[\\s\\S]*?\\]$';
type InitialConsultRole = 'first' | 'second' | 'third' | 'fourth';

const INITIAL_UI_LABELS: Record<InitialConsultRole, string> = {
  first: 'First',
  second: 'Second',
  third: 'Third',
  fourth: 'Fourth',
};

function notReady(node: NodeId): TextCondition {
  return {
    type: 'any',
    conditions: [
      { type: 'regex', ref: { kind: 'output', node }, pattern: ERROR_RESPONSE_PATTERN },
      { type: 'equals', left: { kind: 'output', node }, right: { kind: 'literal', text: SKIP_RESPONSE } },
    ],
  };
}

export function buildConsultGraph(rolesConfig?: ConsultRoles): WorkflowGraph {
  const initialRoles: InitialConsultRole[] = ['first', 'second'];
  if (rolesConfig?.third) {
    initialRoles.push('third');
    if (rolesConfig.fourth) initialRoles.push('fourth');
  }
  const includeReviewer = rolesConfig ? rolesConfig.reviewer !== undefined : true;
  const initialCount = initialRoles.length;

  const roles: WorkflowGraph['roles'] = {
    first: { defaultProvider: DEFAULT_CONSULT_ROLES.first, uiLabel: INITIAL_UI_LABELS.first },
    second: { defaultProvider: DEFAULT_CONSULT_ROLES.second, uiLabel: INITIAL_UI_LABELS.second },
  };
  if (initialRoles.includes('third')) {
    roles.third = { defaultProvider: rolesConfig?.third ?? 'claude', uiLabel: INITIAL_UI_LABELS.third };
  }
  if (initialRoles.includes('fourth')) {
    roles.fourth = { defaultProvider: rolesConfig?.fourth ?? 'gemini', uiLabel: INITIAL_UI_LABELS.fourth };
  }
  if (includeReviewer) {
    roles.reviewer = { defaultProvider: DEFAULT_CONSULT_ROLES.reviewer ?? 'claude', uiLabel: 'Reviewer' };
  }
  roles.summary = { defaultProvider: DEFAULT_CONSULT_ROLES.summary, uiLabel: 'Summary' };

  const initialStatusArgs: PromptArg[] = initialRoles.map((role) => ({
    kind: 'providerName',
    provider: { type: 'role', role },
  }));

  const nodes: Record<string, StepNode> = {};
  for (const role of initialRoles) {
    nodes[role] = {
      kind: 'step',
      provider: { type: 'role', role },
      role,
      label: { builder: `label.consult.${role}` },
      status: {
        builder: 'status.consult.initial',
        args: initialStatusArgs,
      },
      prompt:
        initialCount === 2
          ? { builder: `consult.${role}`, args: [{ kind: 'input', name: 'question' }] }
          : {
              builder: 'consult.initial',
              args: [
                { kind: 'input', name: 'question' },
                { kind: 'literal', value: initialCount },
              ],
            },
      output: `${role}Response`,
      policy: 'serialRunStep',
      parallelGroup: 'initial',
    };
  }

  const initialOutputArgs: PromptArg[] = initialRoles.flatMap((role): PromptArg[] => [
    { kind: 'output', node: role },
    { kind: 'providerName', provider: { type: 'role', role } },
  ]);

  if (includeReviewer) {
    nodes.reviewer = {
      kind: 'step',
      provider: { type: 'role', role: 'reviewer' },
      role: 'reviewer',
      label: { builder: 'label.consult.reviewer' },
      status: { builder: 'status.consult.reviewer' },
      prompt:
        initialCount === 2
          ? {
              builder: 'consult.reviewer',
              args: [{ kind: 'input', name: 'question' }, ...initialOutputArgs],
            }
          : {
              builder: 'consult.reviewerMulti',
              args: [{ kind: 'input', name: 'question' }, ...initialOutputArgs],
            },
      output: 'reviewerResponse',
      policy: 'serialRunStep',
    };
  }

  nodes.summary = {
    kind: 'step',
    provider: { type: 'role', role: 'summary' },
    role: 'summary',
    label: { builder: 'label.consult.summary' },
    status: { builder: 'status.consult.summary' },
    prompt:
      initialCount === 2 && includeReviewer
        ? {
            builder: 'consult.summary',
            args: [
              { kind: 'input', name: 'question' },
              ...initialOutputArgs,
              { kind: 'output', node: 'reviewer' },
              { kind: 'providerName', provider: { type: 'role', role: 'reviewer' } },
            ],
          }
        : {
            builder: 'consult.summaryMulti',
            args: [
              { kind: 'input', name: 'question' },
              { kind: 'literal', value: includeReviewer ? 1 : 0 },
              ...(includeReviewer
                ? ([
                    { kind: 'output', node: 'reviewer' },
                    { kind: 'providerName', provider: { type: 'role', role: 'reviewer' } },
                  ] satisfies PromptArg[])
                : []),
              ...initialOutputArgs,
            ],
          },
    output: 'summaryResponse',
    policy: 'serialRunStep',
  };

  const anyInitialReady: TextCondition = {
    type: 'not',
    condition: { type: 'all', conditions: initialRoles.map((role) => notReady(role)) },
  };

  const edges: GraphEdge[] = includeReviewer
    ? [
        { from: [...initialRoles], to: 'reviewer', when: anyInitialReady },
        { from: 'reviewer', to: 'summary' },
      ]
    : [{ from: [...initialRoles], to: 'summary', when: anyInitialReady }];

  const requiredRoles = includeReviewer ? [...initialRoles, 'reviewer', 'summary'] : [...initialRoles, 'summary'];

  return {
    schemaVersion: 1,
    id: 'consult',
    version: 6,
    mode: 'consult',
    start: 'first',
    roles,
    preflight: {
      kind: 'serial',
      requiredRoles,
      aliasRules: [{ roles: [...initialRoles], unique: true, reason: 'parallel' }],
    },
    nodes,
    edges,
    onComplete: { status: '' },
  };
}

export const consultGraph: WorkflowGraph = buildConsultGraph();
