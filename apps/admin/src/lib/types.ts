export type Role = "OWNER" | "STAFF";

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  business: { id: string; name: string; memberLabel: string; timeZone: string };
}

/** Resultado de una server action que alimenta un formulario. */
export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  ok?: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type DocumentType = "CEDULA" | "PASSPORT";

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  documentType: DocumentType;
  documentId: string;
  phone: string;
  email: string;
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  baseCents: number;
  vatCents: number;
  vatRate: number;
  intervalMonths: number;
  active: boolean;
  createdAt: string;
}

export type SubscriptionStatus = "PENDING" | "ACTIVE" | "PAST_DUE" | "CANCELED";

export interface SubscriptionSummary {
  id: string;
  status: SubscriptionStatus;
  priceCents: number;
  intervalMonths: number;
  nextBillingDate: string | null;
  canceledOn: string | null;
  /** Primer día sin acceso de una suscripción cancelada (exclusivo); antes de esa fecha sigue al día. */
  endsOn: string | null;
  createdAt: string;
  member: { id: string; firstName: string; lastName: string; phone: string };
  plan: { id: string; name: string };
}

export interface PaymentRecord {
  id: string;
  amountCents: number;
  method: "CASH" | "TRANSFER";
  reference: string;
  paidOn: string;
  periodStart: string;
  periodEnd: string;
  registeredBy: string | null;
}

export interface SubscriptionDetail extends SubscriptionSummary {
  baseCents: number;
  vatCents: number;
  payments: PaymentRecord[];
}

export interface DashboardSummary {
  today: string;
  active: number;
  pastDue: number;
  pending: number;
  collectedToday: { count: number; cents: number; cashCents: number };
  paymentsToday: {
    id: string;
    amountCents: number;
    method: PaymentRecord["method"];
    reference: string;
    registeredBy: string;
    subscriptionId: string;
    memberName: string;
    planName: string;
  }[];
  dueSoon: SubscriptionSummary[];
  overdue: SubscriptionSummary[];
  /** Solo para el dueño; null para recepción (lo decide la API). */
  revenue: {
    thisMonthCents: number;
    paymentsThisMonth: number;
    byMonth: { month: string; cents: number }[];
  } | null;
}
