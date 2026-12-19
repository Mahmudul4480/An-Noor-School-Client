export type UserRole =
  | 'guardian'
  | 'teacher'
  | 'accounts'
  | 'manager'
  | 'principal'
  | 'managing_partner'
  | 'director'
  | 'super_admin';

export type StudentStatus = 'Active' | 'Setup Needed' | 'Inactive' | 'left';

export interface Student {
  studentId: string;
  name: string;
  class: string;
  section?: string;
  /** Day or morning. Missing on records taken before shift replaced section at admission. */
  shift?: 'day' | 'morning';
  roll?: string;
  guardianName?: string;
  guardianContact: string;
  guardianEmail?: string;
  status: StudentStatus;
  admissionId?: string;
  inactiveReason?: string;
  photoUrl?: string;
  idCardIssuedAt?: string;
  academicYear?: string;
  dob?: string;
  gender?: string;
  fatherName?: string;
  /** Special monthly tuition set at admission (used for monthly tuition invoices) */
  tuitionReduction?: TuitionReduction;
}

export interface TuitionReduction {
  standardAmount: number;
  reducedAmount: number;
  reason: string;
  reducedBy: string;
  reducedAt: string;
  discountAccountId?: string;
  reasonCode?: string;
}

export interface ParsedStudentRow {
  rowNumber: number;
  student: Student | null;
  errors: string[];
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
  avatar?: string;
}

/* ---------------- Admission & Fee Structure ---------------- */

export type FeeItemKey =
  | 'admissionForm'
  | 'admissionFee'
  | 'digitalFee'
  | 'extraCurricularFee'
  | 'photocopyFee'
  | 'tuitionFee'
  | 'book'
  | 'copy'
  | 'stationery';

export interface FeeStructureItem {
  key: FeeItemKey;
  label: string;
  amount: number;
  /** Tuition Fee is not discountable per school policy; everything else can be. */
  discountable: boolean;
  /** Account this line's collected amount is posted to. Missing on older admissions. */
  accountId?: string;
}

/** Book / copy / stationery taken from inventory during admission. */
export interface AdmissionInventoryLine {
  itemId: string;
  itemName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  accountId: string;
  incomeId?: string;
  movementId?: string;
}

export interface FeeStructure {
  id: string;
  className: string;
  academicYear: string;
  items: FeeStructureItem[];
  updatedAt: string;
}

export interface AdmissionDiscount {
  /** `overall` = concession after gross total; otherwise a legacy per-item discount */
  itemKey: FeeItemKey | 'overall';
  amount: number;
  reason: string;
  /** Nominal account the discount is debited to. Missing on older concessions. */
  accountId?: string;
  reasonCode?: string;
}

export type ApprovalDepartment = 'accounts' | 'manager' | 'principal';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalStep {
  department: ApprovalDepartment;
  label: string;
  status: ApprovalStatus;
  actionedBy?: string;
  note?: string;
  actionedAt?: string;
}

export type AdmissionStatus = 'pending_approval' | 'approved' | 'rejected' | 'cancelled';

export interface Admission {
  id: string;
  formSerial: string;
  studentName: string;
  fatherName?: string;
  motherName?: string;
  dob?: string;
  gender?: string;
  classApplied: string;
  section?: string;
  /** Day or morning. Older admissions keep section and have no shift. */
  shift?: 'day' | 'morning';
  birthRegNo?: string;
  birthRegDocUrl?: string;
  birthRegDocName?: string;
  guardianName: string;
  guardianContact: string;
  guardianEmail?: string;
  address?: string;
  academicYear: string;
  feeItems: FeeStructureItem[];
  discounts: AdmissionDiscount[];
  grossTotal: number;
  totalDiscount: number;
  grandTotal: number;
  /** Amount actually paid at admission. Missing on older records = grandTotal (fully paid). */
  paidAmount?: number;
  /** grandTotal - paidAmount; billed as a student invoice on approval */
  dueAmount?: number;
  /**
   * `paid` when nothing remains. `partial` when a due was kept.
   * Missing on older records means fully paid — do not infer partial from a blank field.
   */
  paymentStatus?: 'paid' | 'partial';
  /** Optional date the guardian promised to clear the admission due (yyyy-mm-dd). */
  dueDate?: string;
  /** Optional note about the admission due. */
  dueNote?: string;
  dueInvoiceId?: string;
  tuitionReduction?: TuitionReduction;
  receivedInAccountId?: string;
  /** Stock sold with this admission. Missing on older records. */
  inventoryLines?: AdmissionInventoryLine[];
  /** True after a cancelled admission has put that stock back. */
  inventoryReturned?: boolean;
  /** How the fee payment was split across accounts once the Principal approved. */
  accountPostings?: { accountId: string; amount: number; label: string }[];
  scannedFormUrl?: string;
  scannedFormName?: string;
  studentPhotoUrl?: string;
  receiptNumber?: string;
  paymentRecorded?: boolean;
  idCardIssued?: boolean;
  guardianLoginMobile?: string;
  guardianTempPassword?: string;
  approvals: ApprovalStep[];
  /** True when a discount or tuition concession sends the whole admission to Principal / MP. */
  hasConcession?: boolean;
  feeKind?: 'admission';
  status: AdmissionStatus;
  cancelReason?: string;
  studentId?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

/* ---------------- Guardian Accounts ---------------- */

export interface GuardianAccount {
  id: string;
  mobile: string;
  authEmail: string;
  guardianName: string;
  studentIds: string[];
  createdAt: string;
}

/* ---------------- Categories (Principal Approval) ---------------- */

export type CategoryType = 'income' | 'expense';

export type CategoryRequestStatus = 'pending' | 'approved' | 'rejected';

export interface CategoryRequest {
  id: string;
  type: CategoryType;
  name: string;
  requestedBy: string;
  status: CategoryRequestStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
  createdAt: string;
}

/* ---------------- Income ---------------- */

export interface Income {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  accountId: string;
  note?: string;
  createdBy?: string;
  createdAt: string;
}

/* ---------------- Day Close ---------------- */

export interface DayCloseRecord {
  id: string;
  date: string;
  totalIncome: number;
  totalExpense: number;
  netCash: number;
  accountSnapshots: {
    accountId: string;
    accountName: string;
    accountType: LedgerAccountType;
    balance: number;
    todayIncome: number;
    todayExpense: number;
  }[];
  depositReminders: {
    accountId: string;
    accountName: string;
    cashInHand: number;
    suggestedDeposit: number;
    message: string;
  }[];
  /** Set when the Principal approves (legacy records: set at close time). */
  closedBy?: string;
  closedAt?: string;
  note?: string;
  /** Missing on legacy records = approved/locked. */
  status?: 'pending_approval' | 'approved' | 'rejected';
  requestedBy?: string;
  requestedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectReason?: string;
}

/* ---------------- Expenses ---------------- */

export interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  accountId: string;
  note?: string;
  createdBy?: string;
  createdAt: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** Payment voucher number, issued once the Principal approves the expense */
  voucherNumber?: string;
}

/* ---------------- Manual Income ---------------- */

/** Any money coming in outside admissions and student invoices — donation, rent, tender, etc. */
export interface IncomeEntry {
  id: string;
  receiptNumber: string;
  date: string;
  category: string;
  /** Who the money came from */
  source: string;
  description: string;
  amount: number;
  accountId: string;
  paymentMethod?: 'cash' | 'bank' | 'mobile';
  /** Deposit slip / transaction number for bank & mobile receipts */
  reference?: string;
  note?: string;
  createdBy?: string;
  createdAt: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** Set only for a counter inventory sale, so the two-copy receipt can be reprinted. */
  saleItemName?: string;
  saleQuantity?: number;
  saleUnit?: string;
  saleUnitPrice?: number;
  saleMovementId?: string;
  /** tuition / admission collections are approved by Manager unless this is a concession */
  feeKind?: 'tuition' | 'admission' | 'other' | 'general';
  hasConcession?: boolean;
  /** Gross fee when a discount was given. Cash `amount` stays the net. */
  grossAmount?: number;
  discountAmount?: number;
  discountReason?: string;
  discountAccountId?: string;
  /** Sale price was under the item's set price, so Principal / MP must approve */
  belowSetPrice?: boolean;
}

/* ---------------- Inventory / Store ---------------- */

export type InventoryPurpose = 'student' | 'school';

/** A consumable the school stocks — student shop items or school-use store items. */
export interface InventoryItem {
  id: string;
  name: string;
  /** Student shop vs school-use store — keeps accounts and physical shelves separate */
  purpose?: InventoryPurpose;
  /** Which class the item is meant for; 'All' when it is not class specific */
  className: string;
  unit: string;
  /** Purchase rate — also the price staff pay */
  costRate: number;
  /** Selling price for students, normally a little above cost */
  studentPrice: number;
  purchasedQty: number;
  soldQty: number;
  /** Reorder level; at or below this a purchase alert is raised */
  lowStockThreshold: number;
  note?: string;
  archived?: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export type InventoryBuyerType = 'student' | 'staff';

export type InventoryMovementType = 'purchase' | 'sale' | 'issue' | 'adjustment';

/** One purchased batch. Sales consume the oldest remaining lot first (FIFO). */
export interface InventoryLot {
  id: string;
  itemId: string;
  itemName: string;
  receivedDate: string;
  quantity: number;
  remainingQty: number;
  unitCost: number;
  note?: string;
  createdBy?: string;
  createdAt: string;
}

export interface InventoryFifoSlice {
  lotId: string;
  lotDate: string;
  quantity: number;
  unitCost: number;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: InventoryMovementType;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  buyerType?: InventoryBuyerType;
  buyerName?: string;
  studentId?: string;
  className?: string;
  accountId?: string;
  date: string;
  note?: string;
  createdBy?: string;
  createdAt: string;
  /** Lots this sale/write-off consumed, oldest first */
  fifoSlices?: InventoryFifoSlice[];
}

export interface InventoryStockAlert {
  item: InventoryItem;
  remaining: number;
  shortBy: number;
}

/* ---------------- Bank / MFS Ledger ---------------- */

export type LedgerAccountType = 'cash' | 'bank' | 'mobile' | 'online' | 'nominal';

export interface LedgerAccount {
  id: string;
  name: string;
  type: LedgerAccountType;
  /** Shown as "Name - AccountNo, BankName". Missing on accounts created earlier. */
  accountNumber?: string;
  bankName?: string;
  /** Nominal accounts are revenue or discount. They are not part of Net Liquidity. */
  statement?: 'money' | 'revenue' | 'discount';
  openingBalance: number;
  createdAt: string;
  /** System-managed accounts cannot be deleted from UI */
  systemManaged?: boolean;
  /** Petty cash can go below zero when someone pays out of pocket */
  allowsOverdraft?: boolean;
}

export type LedgerEntryType = 'debit' | 'credit';

export interface LedgerEntry {
  id: string;
  accountId: string;
  type: LedgerEntryType;
  amount: number;
  reference: string;
  relatedType?: 'admission' | 'expense' | 'transfer' | 'invoice' | 'reversal' | 'income' | 'inventory' | 'revenue' | 'discount';
  relatedId?: string;
  date: string;
  note?: string;
  createdAt: string;
  reversed?: boolean;
  reversalOfEntryId?: string;
}

export interface ReverseRequest {
  id: string;
  entryId: string;
  accountId: string;
  accountName?: string;
  reference: string;
  entryType: LedgerEntryType;
  amount: number;
  reason: string;
  requestedBy: string;
  createdAt: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface StudentCorrectionLog {
  id: string;
  studentId: string;
  field: string;
  oldValue: string;
  newValue: string;
  correctedBy: string;
  correctedAt: string;
  reason?: string;
}

/* ---------------- Reports ---------------- */

export interface FinancialSummary {
  from: string;
  to: string;
  reportLabel: string;
  totalCollections: number;
  admissionCollections: number;
  feeCollections: number;
  totalDiscountsGiven: number;
  totalExpenses: number;
  netCashFlow: number;
  accountBalances: { account: LedgerAccount; balance: number }[];
  admissionsInRange: Admission[];
  invoicesInRange: StudentInvoice[];
  expensesInRange: Expense[];
}

export interface FinancialOverview {
  netLiquidity: number;
  monthlyExpense: number;
  uncollectedDues: number;
  assetValue: number;
  monthlyFlow: { name: string; revenue: number; expense: number }[];
  accountBalances: { account: LedgerAccount; balance: number }[];
}

export interface DirectorClassRow {
  className: string;
  displayName: string;
  totalStudents: number;
  newStudents: number;
  classShifted: string;
  leftStudents: number;
  tuitionCollected: number;
  tuitionDues: number;
  examCollected: number;
  examDues: number;
  previousDuesNote: string;
  isHifz: boolean;
}

export interface DirectorMoneyRow {
  sl: string;
  voucherNo: string;
  label: string;
  folio: string;
  cash: number;
  bank: number;
  total: number;
  isEmpty: boolean;
}

export interface DirectorMoneyTotals {
  cash: number;
  bank: number;
  total: number;
}

export interface DirectorBankLine {
  name: string;
  balance: number;
}

/** Instant director-meeting pack: class collection sheet + income/expense sheet. */
export interface DirectorBriefing {
  generatedAt: string;
  generatedAtLabel: string;
  snapshotDate: string;
  from: string;
  to: string;
  periodLabel: string;
  collectionTitle: string;
  incomeTitle: string;
  schoolName: string;
  schoolAddress: string;
  classRows: DirectorClassRow[];
  academicStudents: number;
  hifzStudents: number;
  receivedRows: DirectorMoneyRow[];
  expenseRows: DirectorMoneyRow[];
  todayReceived: DirectorMoneyTotals;
  todayExpenses: DirectorMoneyTotals;
  totalReceived: DirectorMoneyTotals;
  totalExpenses: DirectorMoneyTotals;
  balanceCd: DirectorMoneyTotals;
  debitTotal: number;
  creditTotal: number;
  bankLines: DirectorBankLine[];
}

/* ---------------- Asset Registry ---------------- */

export interface AssetCategory {
  id: string;
  name: string;
  /** Short code used in asset numbers, e.g. IT, FURN */
  prefix: string;
  nextNumber: number;
  createdAt: string;
  /** Display head (তথ্যপ্রযুক্তি, আসবাব…). Missing on older categories. */
  headId?: string;
  /** Set when this row is a sub-category of another category. */
  parentId?: string;
}

export interface AssetSubCategory {
  id: string;
  headId: string;
  name: string;
  createdAt: string;
  createdBy?: string;
}

export type AssetCondition = 'excellent' | 'good' | 'fair' | 'poor' | 'disposed';

export type AssetStatus = 'active' | 'sold' | 'destroyed';

export type AssetValueEventType = 'revaluation' | 'depreciation' | 'sale' | 'destroy';

export interface SchoolAsset {
  id: string;
  assetNumber: string;
  categoryId: string;
  categoryName: string;
  subCategoryId?: string;
  subCategoryName?: string;
  headId?: string;
  name: string;
  description?: string;
  purchaseValue: number;
  /** Book value after depreciation / revaluation */
  currentValue?: number;
  /** Annual depreciation percent; applied manually once a year */
  depreciationRate?: number;
  lastDepreciatedAt?: string;
  status?: AssetStatus;
  removedAt?: string;
  removalNote?: string;
  saleAmount?: number;
  saleIncomeId?: string;
  purchaseDate?: string;
  location?: string;
  usefulLifeYears?: number;
  condition: AssetCondition;
  serialNumber?: string;
  createdAt: string;
  updatedAt: string;
}

/** Audit trail when an asset is moved from one place to another */
export interface AssetLocationLog {
  id: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  fromLocation: string;
  toLocation: string;
  date: string;
  reason?: string;
  recordedBy?: string;
  createdAt: string;
}

export interface AssetValueLog {
  id: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  type: AssetValueEventType;
  previousValue: number;
  newValue: number;
  percent: number;
  date: string;
  note?: string;
  recordedBy?: string;
  createdAt: string;
}

/* ---------------- Invoicing & Online Payments ---------------- */

export type InvoiceStatus = 'pending' | 'paid' | 'partial' | 'overdue' | 'cancelled';

export type InvoiceFeeType =
  | 'tuitionFee'
  | 'examFee'
  | 'busFee'
  | 'sportsFee'
  | 'utilityBill'
  | 'other';

export type PaymentMethod = 'cash' | 'bank' | 'mobile' | 'online' | 'gateway';

/** One approved (or recorded) collection against a student invoice. */
export interface FeeInstallment {
  id: string;
  /** Cash actually received. A concession-only settlement can be 0. */
  amount: number;
  discountAmount?: number;
  receiptNumber: string;
  accountId: string;
  paymentMethod: PaymentMethod;
  reference?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  requestedBy?: string;
  approvedAt?: string;
  /** Dhaka calendar date (yyyy-mm-dd) this cash is counted on. */
  receivedOn?: string;
}

export type PaymentGatewayProvider = 'bkash' | 'nagad' | 'sslcommerz' | 'stripe' | 'manual';

export interface InvoiceLineItem {
  /** A built-in InvoiceFeeType or the id of a catalog item created by Accounts */
  key: string;
  label: string;
  /** Line total (unit price × quantity) */
  amount: number;
  quantity?: number;
  unitAmount?: number;
}

/** A billable item Accounts can put on a manual invoice (exam fee, khata, dress...) */
export interface InvoiceItemCategory {
  id: string;
  label: string;
  defaultAmount: number;
  /** Built-in rows ship with the system and cannot be deleted */
  builtIn?: boolean;
  archived?: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface StudentInvoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  className: string;
  section?: string;
  shift?: 'day' | 'morning';
  guardianContact: string;
  billingMonth: string;
  academicYear: string;
  lineItems: InvoiceLineItem[];
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  dueDate: string;
  generatedAt: string;
  paidAt?: string;
  paymentMethod?: PaymentMethod;
  paymentAccountId?: string;
  gatewayRef?: string;
  gatewayProvider?: PaymentGatewayProvider;
  receiptNumber?: string;
  autoGenerated?: boolean;
  /** Free-text note printed on the invoice receipt */
  note?: string;
  /** Deposit slip / transaction number captured when the payment was taken */
  paymentReference?: string;
  paymentApprovalStatus?: 'pending' | 'approved' | 'rejected';
  pendingPaymentAmount?: number;
  pendingPaymentAccountId?: string;
  pendingPaymentMethod?: PaymentMethod;
  pendingPaymentReference?: string;
  pendingDiscountAmount?: number;
  pendingDiscountReason?: string;
  pendingDiscountAccountId?: string;
  discountAmount?: number;
  discountReason?: string;
  discountAccountId?: string;
  paymentRequestedAt?: string;
  paymentRequestedBy?: string;
  pendingPaymentNote?: string;
  /** Approved collections. Missing on older invoices; those still count paidAmount once, on paidAt. */
  installments?: FeeInstallment[];
  createdBy?: string;
  feeKind?: 'tuition' | 'admission' | 'other' | 'general';
  hasConcession?: boolean;
}

export type StaffAccessRole = Exclude<UserRole, 'guardian' | 'super_admin'>;

export type StaffAccessStatus = 'active' | 'revoked' | 'pending' | 'rejected' | 'disabled';

/** Principal Office grants dashboard access to a person by email. */
export interface StaffAccessGrant {
  id: string;
  email: string;
  name: string;
  role: StaffAccessRole;
  status: StaffAccessStatus;
  grantedBy: string;
  grantedByEmail?: string;
  grantedAt: string;
  revokedBy?: string;
  revokedAt?: string;
  note?: string;
  /** Teacher login mobile (01XXXXXXXXX). The Auth email is never shown. */
  mobile?: string;
  className?: string;
  section?: string;
  uid?: string;
  /** schoolStaff document id for this teacher, when known. */
  staffId?: string;
}

export interface SchoolSettings {
  schoolName: string;
  shortName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  eiin: string;
  academicYear: string;
  sessionLabel: string;
  principalName: string;
  currency: string;
  fiscalYearStartMonth: string;
  receiptFooter: string;
  smsEnabled: boolean;
  emailNotifyEnabled: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export type StaffTrack = 'teacher' | 'staff';

export type StaffHireStatus = 'pending_approval' | 'active' | 'rejected' | 'inactive';

export type StaffDocumentKind = 'cv' | 'nid' | 'appointment' | 'certificate' | 'other';

export interface StaffDocument {
  id: string;
  kind: StaffDocumentKind;
  name: string;
  url: string;
}

export type DutyKind =
  | 'class_teacher'
  | 'subject_teacher'
  | 'coordinator'
  | 'exam_incharge'
  | 'sports_incharge'
  | 'cultural_incharge'
  | 'discipline_incharge'
  | 'library_incharge'
  | 'transport_incharge'
  | 'office_duty'
  | 'maintenance'
  | 'other';

export type DutyStatus = 'pending' | 'active' | 'ended' | 'rejected';

export interface DutyAssignment {
  id: string;
  kind: DutyKind;
  title: string;
  className?: string;
  section?: string;
  note?: string;
  status: DutyStatus;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  reviewNote?: string;
}

export interface StaffMember {
  id: string;
  employeeId: string;
  track: StaffTrack;
  /** শিক্ষক / স্টাফ / অফিস অ্যাডমিন. Missing on older staff — inferred from track and category. */
  staffGroup?: 'teacher' | 'staff' | 'office_admin';
  category: string;
  designation: string;
  name: string;
  email?: string;
  phone: string;
  gender?: string;
  dob?: string;
  nid?: string;
  address?: string;
  fatherName?: string;
  education?: string;
  experience?: string;
  joiningDate: string;
  photoUrl?: string;
  documents: StaffDocument[];
  duties: DutyAssignment[];
  status: StaffHireStatus;
  createdBy: string;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export type CoordinatorFollowMark = 'following' | 'not_following' | 'partial';
export type CoordinatorLevelMark = 'good' | 'average' | 'needs_attention';
export type CoordinatorPointKind = 'count' | 'count_detail' | 'follow' | 'text' | 'level' | 'behaviour';
export type CoordinatorPrincipalAction = 'noted' | 'appreciation' | 'counsel' | 'warning';

export interface CoordinatorEvaluationPoint {
  pointId: string;
  mark?: string;
  count?: number;
  detail?: string;
  note: string;
  subMarks?: Record<string, string>;
}

export interface CoordinatorEvaluation {
  id: string;
  className: string;
  teacherId: string;
  teacherName: string;
  coordinatorId: string;
  coordinatorName: string;
  date: string;
  points: CoordinatorEvaluationPoint[];
  overallNote?: string;
  createdAt: string;
  updatedAt: string;
  principalAction?: CoordinatorPrincipalAction;
  principalNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type PaymentIntentStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

export interface PaymentIntent {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  amount: number;
  provider: PaymentGatewayProvider;
  status: PaymentIntentStatus;
  gatewaySessionId?: string;
  gatewayTransactionId?: string;
  redirectUrl?: string;
  createdAt: string;
  completedAt?: string;
}
