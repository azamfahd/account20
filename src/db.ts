import Dexie, { type Table } from 'dexie';

export interface Product {
  id?: number;
  name: string;
  cost_price: number;
  sale_price: number;
  stock_quantity: number;
  category: string;
  barcode?: string;
  unit?: string;
  min_stock?: number;
  min_stock_alert?: number;
  supplier_id?: number;
  production_date?: string;
  expiration_date?: string;
  updated_at?: string;
  cloud_id?: string;
  source_device_id?: string;
}

export interface Supplier {
  id?: number;
  name: string;
  phone: string;
  balance: number;
  company?: string;
  notes?: string;
}

export interface SupplierPayment {
  id?: number;
  supplier_id: number;
  amount: number;
  payment_date: string;
  notes?: string;
  previous_balance?: number;
  new_balance?: number;
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface Customer {
  id?: number;
  name: string;
  phone: string;
  balance: number;
  address?: string;
  notes?: string;
  updated_at?: string;
  cloud_id?: string;
  source_device_id?: string;
}

export interface Sale {
  id?: number;
  customer_id: number | null;
  customer_name?: string;
  total_amount: number;
  discount?: number;
  paid_amount?: number;
  remaining_amount?: number;
  payment_status?: 'unpaid' | 'partial' | 'paid' | 'overpaid';
  payment_type: 'cash' | 'debt';
  created_at: string;
  notes?: string;
  previous_balance?: number;
  new_balance?: number;
  cash_basis_tracking?: boolean;
  collected_amount?: number;
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface SaleItem {
  id?: number;
  sale_id: number;
  product_id: number;
  quantity: number;
  price_at_sale: number;
}

export interface Debt {
  id?: number;
  customer_id: number;
  sale_id?: number;
  amount: number;
  type: 'purchase' | 'payment';
  created_at: string;
  notes?: string;
  previous_balance?: number;
  new_balance?: number;
  is_non_cash?: boolean;
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface InventoryLog {
  id?: number;
  product_id: number;
  product_name?: string;
  old_quantity?: number;
  new_quantity?: number;
  change_amount: number;
  reason: string;
  type?: string;
  notes?: string;
  created_at: string;
}

export interface AppSettings {
  id?: number;
  key: string;
  value: any;
}

export interface SyncQueueItem {
  id?: number;
  action: 'create' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Note {
  id?: number;
  title: string;
  content: string;
  created_at: string;
  reminder_date?: string | null;
  is_completed?: boolean;
  priority?: 'normal' | 'high' | 'info' | 'warning';
  category?: 'cashier' | 'external_account' | 'living_expenses' | 'personal_diary' | 'todo';
  color_tag?: string; // 'emerald' | 'rose' | 'amber' | 'sky' | 'purple' | 'slate'
  calculated_total?: number; // total calculated from numbers in note or calculator
  checklist?: NoteChecklistItem[];
  is_pinned?: boolean;
  paper_style?: 'plain' | 'lined' | 'grid' | 'dots' | 'warm' | 'dark';
  font_size?: 'sm' | 'base' | 'lg' | 'xl';
  text_align?: 'right' | 'center' | 'left';
  font_family?: 'sans' | 'mono' | 'serif';
  line_height?: 'compact' | 'normal' | 'relaxed';
  border_style?: 'gold' | 'themed' | 'double' | 'subtle';
  auto_sum?: boolean;
}

export interface SalesSettlement {
  id?: number;
  total_sales: number;
  delivered_amount: number;
  difference: number;
  created_at: string;
  notes?: string;
  cash_withdrawals?: number; // Added to store withdrawals of the cycle
  opening_float?: number;    // Opening cash float included in drawer count
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface SaleRefund {
  id?: number;
  sale_id: number;
  customer_id?: number | null;
  customer_name?: string;
  total_amount: number;
  payment_type: 'cash' | 'debt';
  refunded_cash_amount: number;      // Total cash reversed/returned for this sale
  checkout_cash_amount: number;      // Cash originally counted at checkout in db.sales
  sale_linked_excess_cash?: number;  // Overpayment > total_amount linked via db.debts sale_id
  extra_cash_reversed?: number;      // Cash returned from drawer on later-repaid credit invoices
  refunded_debt_amount: number;      // Debt reversed on customer account
  sale_created_at: string;
  refunded_at: string;
  notes?: string;
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface CashWithdrawal {
  id?: number;
  amount: number;
  by_whom: string;
  reason: string;
  created_at: string;
  is_repaid: boolean; // false if still due to be repaid by cashier, true if repaid
  repay_date?: string;
  cash_box_id?: number;
  user_id?: number;
  user_name?: string;
}

export interface Expense {
  id?: number;
  title: string;
  category: string; // e.g. rent, electricity, salaries, maintenance, supplies, transport, other
  amount: number;
  date: string;
  payment_method?: 'cash' | 'drawer' | 'bank' | 'other';
  cash_box_id?: number;
  notes?: string;
  created_at: string;
  user_id?: number;
  user_name?: string;
}

export interface CashBox {
  id?: number;
  name: string;
  code?: string;
  box_type: 'main' | 'sub';
  opening_balance?: number;
  is_default?: boolean;
  is_active: boolean;
  notes?: string;
  assigned_user_id?: number | null;
  sales_ceiling?: number | null;
  remittance_ceiling?: number | null;
  require_approval_above?: number | null;
  cloud_id?: string;
  updated_at?: string;
  created_at: string;
}

export interface CashBoxTransfer {
  id?: number;
  from_cash_box_id: number;
  to_cash_box_id: number;
  amount: number;
  notes?: string;
  created_by?: string;
  user_id?: number;
  voucher_number?: string;
  approval_status?: 'approved' | 'pending' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  cloud_id?: string;
  created_at: string;
}

export interface AppUser {
  id?: number;
  name: string;
  username?: string;
  google_email?: string;
  role: 'admin' | 'cashier';
  role_template?: 'assistant_manager' | 'senior_accountant' | 'standard_cashier' | 'warehouse_keeper' | 'sales_rep' | 'custom';
  action_permissions?: Record<string, boolean>;
  pin_hash: string;
  password_hash?: string;
  assigned_cash_box_id: number | null;
  can_switch_cash_box?: boolean;
  can_transfer_between_boxes?: boolean;
  can_settle_cash_box?: boolean;
  assigned_sales_ceiling?: number | null;
  assigned_remittance_ceiling?: number | null;
  offline_stock_only?: boolean;
  require_approval_for_vouchers?: boolean;
  require_approval_for_transfers?: boolean;
  workspace_id?: string;
  cloud_id?: string;
  is_active: boolean;
  created_at: string;
}

export interface AccountingVoucher {
  id?: number;
  voucher_number: string;
  voucher_type: 'receipt' | 'payment';
  target_type: 'customer' | 'supplier' | 'cash_box' | 'salary' | 'expense' | 'other';
  party_name: string;
  party_id?: number | null;
  party_phone?: string;
  amount: number;
  cash_box_id: number;
  target_cash_box_id?: number | null;
  payment_method?: 'cash' | 'transfer' | 'network';
  notes?: string;
  user_id?: number;
  user_name?: string;
  approval_status: 'approved' | 'pending' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  affects_cash_box_directly?: boolean;
  source_table?: 'debts' | 'supplierPayments' | 'cashBoxTransfers' | 'standalone';
  source_id?: number;
  created_at: string;
  cloud_id?: string;
}

export interface StockTransfer {
  id?: number;
  transfer_number: string;
  product_id: number;
  product_name: string;
  quantity: number;
  from_location: 'main_warehouse' | 'user_quota';
  to_location: 'user_quota' | 'main_warehouse' | 'branch';
  from_user_id?: number | null;
  to_user_id?: number | null;
  to_user_name?: string;
  notes?: string;
  requested_by?: string;
  user_id?: number;
  approval_status: 'approved' | 'pending' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  created_at: string;
  cloud_id?: string;
}

export interface StockAllocation {
  id?: number;
  user_id: number;
  user_name?: string;
  product_id: number;
  product_name?: string;
  allocated_quantity: number;
  updated_at: string;
}

export interface AIConversationRecord {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface AIMessageRecord {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  intent?: string;
  evidence?: any;
  processingStages?: any;
  reasoningSummary?: string;
}

export interface KnowledgeDocumentRecord {
  id?: number;
  title: string;
  category: string;
  content: string;
  tags?: string[];
  embedding?: number[];
  fileName?: string;
  fileType?: 'TXT' | 'CSV' | 'JSON' | 'PDF' | 'DOCX' | 'MANUAL';
  fileSize?: number;
  createdAt: number;
  updatedAt: number;
}

export interface DocumentChunkRecord {
  id?: number;
  documentId: number;
  chunkIndex: number;
  sectionTitle?: string;
  content: string;
  cleanContent: string;
  wordCount: number;
  tags?: string[];
  embedding?: number[];
  createdAt: number;
}

export interface AIFeedbackRecord {
  id?: number;
  messageId: string;
  userQuery: string;
  responseAnswer: string;
  rating: 'THUMBS_UP' | 'THUMBS_DOWN';
  userComment?: string;
  intent?: string;
  timestamp: number;
}

export interface AITrainingRecord {
  id?: number;
  query: string;
  expectedIntent: string;
  expectedEntities?: string; // JSON string array of Entity
  notes?: string;
  createdAt: number;
}

export interface SyncAuditLogRecord {
  id?: number;
  entityType: 'product' | 'customer' | 'cash_box' | 'sub_user' | 'voucher' | 'cash_transfer' | 'stock_transfer' | 'stock_allocation' | 'workspace';
  entityId: string;
  recordLabel: string;
  action: 'conflict_resolved' | 'pulled_from_cloud' | 'pushed_to_cloud' | 'queued_offline';
  winnerSource: 'local' | 'cloud';
  localUpdatedAt?: string;
  cloudUpdatedAt?: string;
  summary: string;
  previousSnapshot?: string;
  winningSnapshot?: string;
  sourceDeviceId?: string;
  userName?: string;
  createdAt: string;
}

export class GroceryDatabase extends Dexie {
  products!: Table<Product>;
  customers!: Table<Customer>;
  sales!: Table<Sale>;
  saleItems!: Table<SaleItem>;
  debts!: Table<Debt>;
  inventoryLogs!: Table<InventoryLog>;
  settings!: Table<AppSettings>;
  sync_queue!: Table<SyncQueueItem>;
  notes!: Table<Note>;
  salesSettlements!: Table<SalesSettlement>;
  cashWithdrawals!: Table<CashWithdrawal>;
  suppliers!: Table<Supplier>;
  supplierPayments!: Table<SupplierPayment>;
  aiConversations!: Table<AIConversationRecord>;
  aiMessages!: Table<AIMessageRecord>;
  knowledgeDocuments!: Table<KnowledgeDocumentRecord>;
  documentChunks!: Table<DocumentChunkRecord>;
  aiFeedback!: Table<AIFeedbackRecord>;
  aiTrainingData!: Table<AITrainingRecord>;
  expenses!: Table<Expense>;
  saleRefunds!: Table<SaleRefund>;
  cashBoxes!: Table<CashBox>;
  cashBoxTransfers!: Table<CashBoxTransfer>;
  appUsers!: Table<AppUser>;
  vouchers!: Table<AccountingVoucher>;
  stockTransfers!: Table<StockTransfer>;
  stockAllocations!: Table<StockAllocation>;
  syncAuditLog!: Table<SyncAuditLogRecord>;

  constructor() {
    super('GroceryDB');
    this.version(4).stores({
      products: '++id, name, category, stock_quantity',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp'
    });
    this.version(5).stores({
      products: '++id, name, category, stock_quantity, barcode',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp'
    });
    this.version(6).stores({
      products: '++id, name, category, stock_quantity, barcode',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed'
    });
    this.version(7).stores({
      products: '++id, name, category, stock_quantity, barcode',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at'
    });
    this.version(8).stores({
      products: '++id, name, category, stock_quantity, barcode',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid'
    });
    this.version(9).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date'
    });
    this.version(10).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date'
    });
    this.version(11).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role'
    });
    this.version(12).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt'
    });
    this.version(13).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp'
    });
    this.version(15).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities'
    });
    this.version(16).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities'
    });
    this.version(17).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities',
      expenses: '++id, category, date, created_at'
    });
    this.version(18).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at',
      cashWithdrawals: '++id, created_at, is_repaid',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities',
      expenses: '++id, category, date, created_at',
      saleRefunds: '++id, sale_id, customer_id, refunded_at, sale_created_at'
    });
    this.version(19).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type, cash_box_id',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type, cash_box_id',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at, cash_box_id',
      cashWithdrawals: '++id, created_at, is_repaid, cash_box_id',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date, cash_box_id',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities',
      expenses: '++id, category, date, created_at, payment_method, cash_box_id',
      saleRefunds: '++id, sale_id, customer_id, refunded_at, sale_created_at, cash_box_id',
      cashBoxes: '++id, box_type, is_default, is_active, created_at',
      cashBoxTransfers: '++id, from_cash_box_id, to_cash_box_id, created_at',
      appUsers: '++id, name, role, assigned_cash_box_id, is_active'
    });
    this.version(20).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type, cash_box_id, user_id',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type, cash_box_id',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at, cash_box_id',
      cashWithdrawals: '++id, created_at, is_repaid, cash_box_id',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date, cash_box_id',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities',
      expenses: '++id, category, date, created_at, payment_method, cash_box_id',
      saleRefunds: '++id, sale_id, customer_id, refunded_at, sale_created_at, cash_box_id',
      cashBoxes: '++id, box_type, is_default, is_active, assigned_user_id, created_at',
      cashBoxTransfers: '++id, from_cash_box_id, to_cash_box_id, approval_status, created_at',
      appUsers: '++id, name, username, role, assigned_cash_box_id, is_active',
      vouchers: '++id, voucher_number, voucher_type, target_type, cash_box_id, target_cash_box_id, user_id, approval_status, created_at',
      stockTransfers: '++id, product_id, from_location, to_location, to_user_id, approval_status, created_at',
      stockAllocations: '++id, [user_id+product_id], user_id, product_id, updated_at'
    });
    this.version(21).stores({
      products: '++id, name, category, stock_quantity, barcode, supplier_id, expiration_date',
      customers: '++id, name, phone',
      sales: '++id, customer_id, created_at, payment_type, cash_box_id, user_id',
      saleItems: '++id, sale_id, product_id',
      debts: '++id, customer_id, sale_id, created_at, type, cash_box_id',
      inventoryLogs: '++id, product_id, created_at',
      settings: '++id, key',
      sync_queue: '++id, table, timestamp',
      notes: '++id, created_at, reminder_date, is_completed',
      salesSettlements: '++id, created_at, cash_box_id',
      cashWithdrawals: '++id, created_at, is_repaid, cash_box_id',
      suppliers: '++id, name, phone',
      supplierPayments: '++id, supplier_id, payment_date, cash_box_id',
      aiConversations: 'id, createdAt, updatedAt',
      aiMessages: 'id, conversationId, timestamp, role',
      knowledgeDocuments: '++id, title, category, *tags, createdAt',
      documentChunks: '++id, documentId, chunkIndex, *tags, createdAt',
      aiFeedback: '++id, messageId, rating, timestamp',
      aiTrainingData: '++id, query, expectedIntent, expectedEntities',
      expenses: '++id, category, date, created_at, payment_method, cash_box_id',
      saleRefunds: '++id, sale_id, customer_id, refunded_at, sale_created_at, cash_box_id',
      cashBoxes: '++id, box_type, is_default, is_active, assigned_user_id, created_at',
      cashBoxTransfers: '++id, from_cash_box_id, to_cash_box_id, approval_status, created_at',
      appUsers: '++id, name, username, role, assigned_cash_box_id, is_active',
      vouchers: '++id, voucher_number, voucher_type, target_type, cash_box_id, target_cash_box_id, user_id, approval_status, created_at',
      stockTransfers: '++id, product_id, from_location, to_location, to_user_id, approval_status, created_at',
      stockAllocations: '++id, [user_id+product_id], user_id, product_id, updated_at',
      syncAuditLog: '++id, entityType, entityId, winnerSource, createdAt'
    });

    const attachTimestampHooks = (table: Table<any>) => {
      table.hook('creating', (_primKey, obj) => {
        if (obj && !obj.updated_at) {
          obj.updated_at = new Date().toISOString();
        }
      });
      table.hook('updating', (mods: any) => {
        if (mods && !('updated_at' in mods)) {
          return { updated_at: new Date().toISOString() };
        }
        return undefined;
      });
    };

    attachTimestampHooks(this.products);
    attachTimestampHooks(this.customers);
    attachTimestampHooks(this.cashBoxes);
  }
}

export const db = new GroceryDatabase();

let ensureMainCashBoxPromise: Promise<CashBox> | null = null;

export async function ensureDefaultMainCashBox(): Promise<CashBox> {
  if (ensureMainCashBoxPromise) return ensureMainCashBoxPromise;
  ensureMainCashBoxPromise = (async () => {
    const existing = await db.cashBoxes.toArray();
    const mainBox = existing.find(b => b.is_default || b.box_type === 'main');
    if (mainBox) return mainBox;
    const id = await db.cashBoxes.add({
      name: 'الصندوق الرئيسي',
      code: 'MAIN',
      box_type: 'main',
      opening_balance: 0,
      is_default: true,
      is_active: true,
      notes: 'الصندوق الرئيسي للمنشأة',
      created_at: new Date().toISOString(),
    });
    return (await db.cashBoxes.get(id))!;
  })();
  try {
    return await ensureMainCashBoxPromise;
  } finally {
    ensureMainCashBoxPromise = null;
  }
}

// Seed initial data if empty
export async function seedDatabase() {
  await ensureDefaultMainCashBox();
  const isFirstRun = await db.settings.where('key').equals('isFirstRun').first();
  if (!isFirstRun) {
    await db.products.bulkAdd([
      { name: "أرز بسمتي 5كج", cost_price: 30, sale_price: 45, stock_quantity: 20, category: "مواد غذائية" },
      { name: "زيت طبخ 1.5لتر", cost_price: 12, sale_price: 18, stock_quantity: 15, category: "زيوت" },
      { name: "حليب طويل الأجل", cost_price: 3, sale_price: 5, stock_quantity: 4, category: "ألبان" },
      { name: "سكر ناعم 2كج", cost_price: 8, sale_price: 12, stock_quantity: 25, category: "مواد غذائية" },
      { name: "مكرونة 400جم", cost_price: 2, sale_price: 3.5, stock_quantity: 50, category: "مواد غذائية" },
      { name: "صابون يدين", cost_price: 5, sale_price: 8, stock_quantity: 12, category: "منظفات" },
      { name: "شاي أحمر 100 كيس", cost_price: 10, sale_price: 15, stock_quantity: 30, category: "مشروبات" },
      { name: "قهوة عربية 500جم", cost_price: 25, sale_price: 40, stock_quantity: 10, category: "مشروبات" },
      { name: "دقيق فاخر 1كج", cost_price: 4, sale_price: 6, stock_quantity: 40, category: "مواد غذائية" },
      { name: "صلصة طماطم", cost_price: 1.5, sale_price: 2.5, stock_quantity: 60, category: "مواد غذائية" }
    ]);

    await db.customers.bulkAdd([
      { name: "أحمد محمد", phone: "0501234567", balance: 150 },
      { name: "سارة علي", phone: "0557654321", balance: 0 },
      { name: "خالد عبدالله", phone: "0561112223", balance: 45 }
    ]);

    if (db.knowledgeDocuments) {
      const count = await db.knowledgeDocuments.count();
      if (count === 0) {
        const now = Date.now();
        await db.knowledgeDocuments.bulkAdd([
          {
            title: 'كيفية إضافة منتج جديد إلى النظام',
            category: 'دليل استخدام',
            content: 'لإضافة منتج جديد، اذهب إلى قائمة المنتجات والمخزون، اضغط على زر "إضافة منتج جديد"، ادخل الاسم، سعر التكلفة، سعر البيع، الكمية، والباركود ثم اضغط حفظ.',
            tags: ['إضافة', 'منتج', 'مخزون', 'طريقة'],
            createdAt: now,
            updatedAt: now,
          },
          {
            title: 'كيفية تسديد دين أو تسجيل دين لزبون',
            category: 'دليل استخدام',
            content: 'لتسجيل دين، اختر الدفع الآجل (دين) عند إتمام الفاتورة واختيار الزبون. لتسديد الدين، افتح قائمة العملاء، اختر الزبون المطلوب، واضغط "تسديد مبلغ" وادخل القيمة.',
            tags: ['دين', 'عملاء', 'زبون', 'تسديد'],
            createdAt: now,
            updatedAt: now,
          },
          {
            title: 'طريقة طباعة الفواتير وكشوفات الحساب',
            category: 'دليل استخدام',
            content: 'يمكنك طباعة الفاتورة فور إتمام البيع عبر زر الطباعة، أو تصدير كشف حساب زبون أو مورد إلى ملف PDF بضغط زر "تصدير كشف حساب".',
            tags: ['طباعة', 'فاتورة', 'كشف حساب', 'PDF'],
            createdAt: now,
            updatedAt: now,
          },
          {
            title: 'سياسة إرجاع واستبدال البضائع',
            category: 'سياسة',
            content: 'يمكن للعميل إرجاع البضائع السليمة خلال 3 أيام من تاريخ الشراء بشرط وجود الفاتورة الأصلية وأن تكون السلعة في حالتها الأصلية.',
            tags: ['إرجاع', 'استبدال', 'سياسة', 'فاتورة'],
            createdAt: now,
            updatedAt: now,
          },
        ]);
      }
    }
    
    await db.settings.add({ key: 'isFirstRun', value: false });
  }
}
