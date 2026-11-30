/**
 * Commercial Account = SaaS customer relationship dossier (P4).
 * Not a tenant, not a Business Backend organization, not the vertical’s end consumer.
 */

export type CommercialAccountStatus =
  | "PROSPECT"
  | "QUALIFIED"
  | "ACTIVE_CUSTOMER"
  | "INACTIVE"
  | "ARCHIVED"
  | "MERGED";

export type CommercialAccountType =
  | "PROSPECT_ORGANIZATION"
  | "BUSINESS_ORGANIZATION"
  | "CORPORATE_GROUP"
  | "HOLDING"
  | "SUBSIDIARY"
  | "FRANCHISE_GROUP"
  | "DISTRIBUTION_PARTNER"
  | "RESELLER"
  | "STRATEGIC_ACCOUNT"
  | "EXISTING_COMMERCIAL_ACCOUNT";

export type CommercialAccount = {
  id: string;
  accountNumber: string;
  legalName: string;
  tradeName: string | null;
  accountType: string;
  status: string;
  country: string | null;
  region: string | null;
  city: string | null;
  addressLine1: string | null;
  addressLine2?: string | null;
  postalCode?: string | null;
  industry: string | null;
  companySize: string | null;
  website: string | null;
  legalIdentifier: string | null;
  legalIdentifierType: string | null;
  emailDomainNormalized: string | null;
  phoneNormalized: string | null;
  parentAccountId: string | null;
  ownerAdministratorId: string | null;
  teamId: string | null;
  primaryProductId: string | null;
  verticalId: string | null;
  mergedIntoAccountId?: string | null;
  nameNormalized?: string;
  billingInfo?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
};

export type SalesContact = {
  id: string;
  accountId: string;
  firstName: string;
  lastName: string;
  emailNormalized?: string | null;
  phoneNormalized?: string | null;
  jobTitle?: string | null;
  department?: string | null;
  stakeholderType?: string | null;
  influenceLevel?: string | null;
  communicationPreference?: string | null;
  ownerAdministratorId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AccountTimelineEvent = {
  id: string;
  accountId: string;
  eventType: string;
  provenance: string;
  title: string;
  body?: string | null;
  actorId?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type DuplicateAccountCandidate = {
  account: CommercialAccount;
  matchReasons: string[];
};
