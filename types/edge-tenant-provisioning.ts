/** P7 — Tenant provisioning runs. Mirrors backend `tenant-provisioning-run.ts`. */
export type TenantRunStatus = "PENDING" | "RUNNING" | "WAITING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
export type TenantRunStageStatus = "PENDING" | "RUNNING" | "WAITING" | "DONE" | "FAILED";

export type TenantRunStageState = {
  status: TenantRunStageStatus;
  attempts: number;
  startedAt: string | null;
  completedAt: string | null;
  refs: Record<string, unknown>;
  errorCode: string | null;
  errorMessage: string | null;
  retryable: boolean | null;
};

export type TenantProvisioningRun = {
  id: string;
  provisioningRequestId: string;
  productTenantId: string;
  productId: string;
  accountId: string;
  subscriptionId: string;
  authorizationId: string;
  authorizationVersion: number;
  correlationId: string;
  status: TenantRunStatus;
  currentStage: string | null;
  stages: Record<string, TenantRunStageState>;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  nextAttemptAt: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type TenantProvisioningRunEvent = {
  id: string;
  action: string;
  stage: string | null;
  status: string;
  details: Record<string, unknown>;
  actorId: string;
  createdAt: string;
};

export type TenantProvisioningRunDetail = {
  run: TenantProvisioningRun;
  events: TenantProvisioningRunEvent[];
  stageOrder: string[];
};
