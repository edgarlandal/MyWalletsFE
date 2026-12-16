import type { PlanType } from '../entities/plan';

/** Declarative form/payload rules per plan type. Presentation renders fields from this; requests are shaped by it. */
export type PlanTypeConfig = {
  /** none: never sent; required: rate mandatory; optional: rate may be omitted. */
  interest: 'none' | 'required' | 'optional';
  deferral: boolean;
};

export const PLAN_TYPE_CONFIG: Record<PlanType, PlanTypeConfig> = {
  no_interest: { interest: 'none', deferral: false },
  with_interest: { interest: 'required', deferral: false },
  deferred: { interest: 'optional', deferral: true },
};
