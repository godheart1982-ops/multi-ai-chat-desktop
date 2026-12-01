import { DEFAULT_DEBATE_ROLES } from '../../../shared/constants';
import type { DebateRoles } from '../../../shared/types';
import type { GraphEdge, GraphRole, PromptArg, StepNode, WorkflowGraph } from './types';

export function buildDebateGraph(rolesConfig: DebateRoles = DEFAULT_DEBATE_ROLES): WorkflowGraph {
  const hasPro2 = Boolean(rolesConfig.pro2);
  const hasCon2 = Boolean(rolesConfig.con2);

  const roles: Record<string, GraphRole> = {
    pro: { defaultProvider: rolesConfig.pro ?? DEFAULT_DEBATE_ROLES.pro, uiLabel: 'Pro' },
    con: { defaultProvider: rolesConfig.con ?? DEFAULT_DEBATE_ROLES.con, uiLabel: 'Con' },
    ...(hasPro2 ? { pro2: { defaultProvider: rolesConfig.pro2!, uiLabel: 'Pro 2' } } : {}),
    ...(hasCon2 ? { con2: { defaultProvider: rolesConfig.con2!, uiLabel: 'Con 2' } } : {}),
    judge: { defaultProvider: rolesConfig.judge ?? DEFAULT_DEBATE_ROLES.judge, uiLabel: 'Judge' },
    summary: { defaultProvider: rolesConfig.summary ?? DEFAULT_DEBATE_ROLES.summary, uiLabel: 'Summary' },
  };

  const requiredRoles = Object.keys(roles);
  const judgeDebateArgs: PromptArg[] = [
    { kind: 'input', name: 'question' },
    { kind: 'output', node: 'pro' },
    { kind: 'literal', value: hasPro2 ? '正方一辯觀點' : '正方觀點' },
    { kind: 'output', node: 'con' },
    { kind: 'literal', value: hasCon2 ? '反方一辯觀點' : '反方觀點' },
  ];
  if (hasPro2) {
    judgeDebateArgs.push({ kind: 'output', node: 'pro2' }, { kind: 'literal', value: '正方二辯觀點' });
  }
  if (hasCon2) {
    judgeDebateArgs.push({ kind: 'output', node: 'con2' }, { kind: 'literal', value: '反方二辯觀點' });
  }

  const useMulti = hasPro2 || hasCon2;

  const nodes: Record<string, StepNode> = {
    pro: {
      kind: 'step',
      provider: { type: 'role', role: 'pro' },
      role: 'pro',
      label: { builder: 'label.debate.pro' },
      status: { builder: 'status.debate.pro' },
      prompt: { builder: 'debate.pro', args: [{ kind: 'input', name: 'question' }] },
      output: 'proResponse',
      policy: 'serialRunStep',
    },
    con: {
      kind: 'step',
      provider: { type: 'role', role: 'con' },
      role: 'con',
      label: { builder: 'label.debate.con' },
      status: { builder: 'status.debate.con' },
      prompt: {
        builder: 'debate.con',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'pro' },
        ],
      },
      output: 'conResponse',
      policy: 'serialRunStep',
    },
  };

  const order: string[] = ['pro', 'con'];

  if (hasPro2) {
    nodes.pro2 = {
      kind: 'step',
      provider: { type: 'role', role: 'pro2' },
      role: 'pro2',
      label: { builder: 'label.debate.pro2' },
      status: { builder: 'status.debate.pro2' },
      prompt: {
        builder: 'debate.pro2',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'pro' },
          { kind: 'output', node: 'con' },
        ],
      },
      output: 'pro2Response',
      policy: 'serialRunStep',
    };
    order.push('pro2');
  }

  if (hasCon2) {
    const con2Args: PromptArg[] = [
      { kind: 'input', name: 'question' },
      { kind: 'output', node: 'pro' },
      { kind: 'output', node: 'con' },
    ];
    if (hasPro2) con2Args.push({ kind: 'output', node: 'pro2' });
    nodes.con2 = {
      kind: 'step',
      provider: { type: 'role', role: 'con2' },
      role: 'con2',
      label: { builder: 'label.debate.con2' },
      status: { builder: 'status.debate.con2' },
      prompt: {
        builder: 'debate.con2',
        args: con2Args,
      },
      output: 'con2Response',
      policy: 'serialRunStep',
    };
    order.push('con2');
  }

  nodes.judge = {
    kind: 'step',
    provider: { type: 'role', role: 'judge' },
    role: 'judge',
    label: { builder: 'label.debate.judge' },
    status: { builder: 'status.debate.judge' },
    prompt: useMulti
      ? { builder: 'debate.judgeMulti', args: judgeDebateArgs }
      : {
          builder: 'debate.judge',
          args: [
            { kind: 'input', name: 'question' },
            { kind: 'output', node: 'pro' },
            { kind: 'output', node: 'con' },
          ],
        },
    output: 'judgeResponse',
    policy: 'serialRunStep',
  };
  order.push('judge');

  nodes.summary = {
    kind: 'step',
    provider: { type: 'role', role: 'summary' },
    role: 'summary',
    label: { builder: 'label.debate.summary' },
    status: { builder: 'status.debate.summary' },
    prompt: useMulti
      ? {
          builder: 'debate.summaryMulti',
          args: [
            { kind: 'input', name: 'question' },
            { kind: 'output', node: 'judge' },
            ...judgeDebateArgs.slice(1),
          ],
        }
      : {
          builder: 'debate.summary',
          args: [
            { kind: 'input', name: 'question' },
            { kind: 'output', node: 'pro' },
            { kind: 'output', node: 'con' },
            { kind: 'output', node: 'judge' },
          ],
        },
    output: 'summaryResponse',
    policy: 'serialRunStep',
  };
  order.push('summary');

  const edges: GraphEdge[] = order.slice(0, -1).map((from, idx) => ({ from, to: order[idx + 1] }));

  return {
    schemaVersion: 1,
    id: 'debate',
    version: 5,
    mode: 'debate',
    start: 'pro',
    roles,
    preflight: { kind: 'serial', requiredRoles },
    nodes,
    edges,
    onComplete: { status: '' },
  };
}

export const debateGraph: WorkflowGraph = buildDebateGraph();
