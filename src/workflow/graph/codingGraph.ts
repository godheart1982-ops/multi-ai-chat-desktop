import { DEFAULT_CODING_ROLES } from '../../../shared/constants';
import type { CodingRoles } from '../../../shared/types';
import type { GraphEdge, GraphRole, PromptArg, StepNode, WorkflowGraph } from './types';

export function buildCodingGraph(rolesConfig: CodingRoles = DEFAULT_CODING_ROLES): WorkflowGraph {
  const hasReviewer2 = Boolean(rolesConfig.reviewer2);
  const hasTester2 = Boolean(rolesConfig.tester2);
  const useMultiCoderV2 = hasReviewer2 || hasTester2;

  const roles: Record<string, GraphRole> = {
    planner: { defaultProvider: rolesConfig.planner ?? DEFAULT_CODING_ROLES.planner, uiLabel: 'Planner' },
    reviewer: { defaultProvider: rolesConfig.reviewer ?? DEFAULT_CODING_ROLES.reviewer, uiLabel: 'Reviewer' },
    ...(hasReviewer2 ? { reviewer2: { defaultProvider: rolesConfig.reviewer2!, uiLabel: 'Reviewer 2' } } : {}),
    coder: { defaultProvider: rolesConfig.coder ?? DEFAULT_CODING_ROLES.coder, uiLabel: 'Coder' },
    tester: { defaultProvider: rolesConfig.tester ?? DEFAULT_CODING_ROLES.tester, uiLabel: 'Tester' },
    ...(hasTester2 ? { tester2: { defaultProvider: rolesConfig.tester2!, uiLabel: 'Tester 2' } } : {}),
  };

  const requiredRoles = Object.keys(roles);

  const nodes: Record<string, StepNode> = {
    plannerSpec: {
      kind: 'step',
      provider: { type: 'role', role: 'planner' },
      role: 'planner',
      label: { builder: 'label.coding.plannerSpec' },
      status: { builder: 'status.coding.plannerSpec' },
      prompt: { builder: 'coding.plannerSpec', args: [{ kind: 'input', name: 'question' }] },
      output: 'spec',
      policy: 'serialRunStep',
    },
    reviewerSpec: {
      kind: 'step',
      provider: { type: 'role', role: 'reviewer' },
      role: 'reviewer',
      label: { builder: 'label.coding.reviewerSpec' },
      status: { builder: 'status.coding.reviewerSpec' },
      prompt: {
        builder: 'coding.reviewerSpec',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'plannerSpec' },
          { kind: 'providerName', provider: { type: 'role', role: 'planner' } },
        ],
      },
      output: 'specReview',
      policy: 'serialRunStep',
    },
    coderV1: {
      kind: 'step',
      provider: { type: 'role', role: 'coder' },
      role: 'coder',
      label: { builder: 'label.coding.coderV1' },
      status: { builder: 'status.coding.coderV1' },
      prompt: {
        builder: 'coding.coderV1',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'plannerSpec' },
          { kind: 'providerName', provider: { type: 'role', role: 'planner' } },
          { kind: 'output', node: 'reviewerSpec' },
          { kind: 'providerName', provider: { type: 'role', role: 'reviewer' } },
        ],
      },
      output: 'codeV1',
      policy: 'serialRunStep',
    },
    reviewerCode: {
      kind: 'step',
      provider: { type: 'role', role: 'reviewer' },
      role: 'reviewer',
      label: { builder: 'label.coding.reviewerCode' },
      status: { builder: 'status.coding.reviewerCode' },
      prompt: {
        builder: 'coding.reviewerCode',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'coderV1' },
          { kind: 'providerName', provider: { type: 'role', role: 'coder' } },
        ],
      },
      output: 'codeReview',
      policy: 'serialRunStep',
    },
  };

  const order: string[] = ['plannerSpec', 'reviewerSpec', 'coderV1', 'reviewerCode'];

  if (hasReviewer2) {
    nodes.reviewer2Code = {
      kind: 'step',
      provider: { type: 'role', role: 'reviewer2' },
      role: 'reviewer2',
      label: { builder: 'label.coding.reviewer2Code' },
      status: { builder: 'status.coding.reviewer2Code' },
      prompt: {
        builder: 'coding.reviewer2Code',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'coderV1' },
          { kind: 'providerName', provider: { type: 'role', role: 'coder' } },
        ],
      },
      output: 'codeReview2',
      policy: 'serialRunStep',
    };
    order.push('reviewer2Code');
  }

  nodes.testerCases = {
    kind: 'step',
    provider: { type: 'role', role: 'tester' },
    role: 'tester',
    label: { builder: 'label.coding.testerCases' },
    status: { builder: 'status.coding.testerCases' },
    prompt: {
      builder: 'coding.testerCases',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'output', node: 'coderV1' },
        { kind: 'providerName', provider: { type: 'role', role: 'coder' } },
      ],
    },
    output: 'testReport',
    policy: 'serialRunStep',
  };
  order.push('testerCases');

  if (hasTester2) {
    nodes.tester2Cases = {
      kind: 'step',
      provider: { type: 'role', role: 'tester2' },
      role: 'tester2',
      label: { builder: 'label.coding.tester2Cases' },
      status: { builder: 'status.coding.tester2Cases' },
      prompt: {
        builder: 'coding.tester2Cases',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'output', node: 'coderV1' },
          { kind: 'providerName', provider: { type: 'role', role: 'coder' } },
        ],
      },
      output: 'testReport2',
      policy: 'serialRunStep',
    };
    order.push('tester2Cases');
  }

  const coderV2MultiArgs: PromptArg[] = [
    { kind: 'input', name: 'question' },
    { kind: 'output', node: 'coderV1' },
    { kind: 'output', node: 'reviewerCode' },
    { kind: 'providerName', provider: { type: 'role', role: 'reviewer' } },
    { kind: 'literal', value: 'Code Review' },
  ];
  if (hasReviewer2) {
    coderV2MultiArgs.push(
      { kind: 'output', node: 'reviewer2Code' },
      { kind: 'providerName', provider: { type: 'role', role: 'reviewer2' } },
      { kind: 'literal', value: '安全与性能复审' },
    );
  }
  coderV2MultiArgs.push(
    { kind: 'output', node: 'testerCases' },
    { kind: 'providerName', provider: { type: 'role', role: 'tester' } },
    { kind: 'literal', value: '测试报告' },
  );
  if (hasTester2) {
    coderV2MultiArgs.push(
      { kind: 'output', node: 'tester2Cases' },
      { kind: 'providerName', provider: { type: 'role', role: 'tester2' } },
      { kind: 'literal', value: '边界与异常测试报告' },
    );
  }

  nodes.coderV2 = {
    kind: 'step',
    provider: { type: 'role', role: 'coder' },
    role: 'coder',
    label: { builder: 'label.coding.coderV2' },
    status: { builder: 'status.coding.coderV2' },
    prompt: useMultiCoderV2
      ? { builder: 'coding.coderV2Multi', args: coderV2MultiArgs }
      : {
          builder: 'coding.coderV2',
          args: [
            { kind: 'input', name: 'question' },
            { kind: 'output', node: 'coderV1' },
            { kind: 'output', node: 'reviewerCode' },
            { kind: 'providerName', provider: { type: 'role', role: 'reviewer' } },
            { kind: 'output', node: 'testerCases' },
            { kind: 'providerName', provider: { type: 'role', role: 'tester' } },
          ],
        },
    output: 'codeV2',
    policy: 'serialRunStep',
  };
  order.push('coderV2');

  nodes.plannerAcceptance = {
    kind: 'step',
    provider: { type: 'role', role: 'planner' },
    role: 'planner',
    label: { builder: 'label.coding.plannerAcceptance' },
    status: { builder: 'status.coding.plannerAcceptance' },
    prompt: {
      builder: 'coding.plannerAcceptance',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'output', node: 'coderV2' },
        { kind: 'providerName', provider: { type: 'role', role: 'coder' } },
        { kind: 'output', node: 'plannerSpec' },
      ],
    },
    output: 'acceptance',
    policy: 'serialRunStep',
  };
  order.push('plannerAcceptance');

  nodes.coderFinal = {
    kind: 'step',
    provider: { type: 'role', role: 'coder' },
    role: 'coder',
    label: { builder: 'label.coding.coderFinal' },
    status: { builder: 'status.coding.coderFinal' },
    prompt: {
      builder: 'coding.coderFinal',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'output', node: 'coderV2' },
        { kind: 'output', node: 'plannerAcceptance' },
        { kind: 'providerName', provider: { type: 'role', role: 'planner' } },
      ],
    },
    output: 'finalCode',
    policy: 'serialRunStep',
  };
  order.push('coderFinal');

  const edges: GraphEdge[] = order.slice(0, -1).map((from, idx) => ({ from, to: order[idx + 1] }));

  return {
    schemaVersion: 1,
    id: 'coding',
    version: 5,
    mode: 'coding',
    start: 'plannerSpec',
    roles,
    preflight: { kind: 'serial', requiredRoles },
    nodes,
    edges,
    onComplete: { status: '' },
  };
}

export const codingGraph: WorkflowGraph = buildCodingGraph();
