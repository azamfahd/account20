import { Capacitor } from '@capacitor/core';
import { db, ensureDefaultMainCashBox } from '../db';

// This sync service replicates IndexedDB (Dexie) data into a native SQLite database on Android/iOS
// using @capacitor-community/sqlite.
// It resolves the "cache clearing" risk by using SQLite as the single source of truth (gold standard)
// on native devices, while utilizing Dexie's fast useLiveQuery inside the React frontend.

let sqliteConnection: any = null;
let sqliteDb: any = null;
let isSyncing = false;
let hooksRegistered = false;

// Dynamic import for Capacitor SQLite to avoid breaking the Web Preview
async function getCapacitorSQLite() {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const { SQLiteConnection, CapacitorSQLite } = await import('@capacitor-community/sqlite');
    return { SQLiteConnection, CapacitorSQLite };
  } catch (err) {
    console.error('Failed to import @capacitor-community/sqlite:', err);
    return null;
  }
}

/**
 * Initializes the SQLite database on Native platform and synchronizes with Dexie
 */
export async function initializeSQLiteSync(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    console.log('🌐 Web Environment detected: Using IndexedDB (Dexie) directly.');
    return;
  }

  console.log('📱 Native APK Platform detected: Starting Native SQLite Sync System...');
  
  const capSqlite = await getCapacitorSQLite();
  if (!capSqlite) {
    console.warn('⚠️ @capacitor-community/sqlite is not available. Operating in WebView-only mode.');
    return;
  }

  try {
    const { SQLiteConnection, CapacitorSQLite } = capSqlite;
    sqliteConnection = new SQLiteConnection(CapacitorSQLite);
    
    // Create connection to the native database
    // false = read-only (we want read-write so false), "no-encryption"
    sqliteDb = await sqliteConnection.createConnection('SmartAccounting_Local.db', false, 'no-encryption', 1, false);
    await sqliteDb.open();
    
    console.log('✅ Native SQLite connection opened successfully.');

    // Initialize all tables in SQLite
    await createSQLiteTables();

    // Synchronize data between Dexie and SQLite
    await performInitialDataSync();

    // Register Dexie hooks to listen for real-time changes
    registerDexieSyncHooks();

  } catch (error) {
    console.error('❌ Failed to initialize Native SQLite Sync:', error);
  }
}

/**
 * Creates mirroring SQLite tables
 */
async function createSQLiteTables(): Promise<void> {
  if (!sqliteDb) return;

  const queries = [
    // 1. Products table
    `CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      cost_price REAL,
      sale_price REAL,
      stock_quantity REAL,
      category TEXT,
      barcode TEXT,
      unit TEXT,
      min_stock REAL,
      min_stock_alert REAL,
      supplier_id INTEGER,
      production_date TEXT,
      expiration_date TEXT,
      cloud_id TEXT,
      source_device_id TEXT,
      updated_at TEXT
    );`,

    // 2. Customers table
    `CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      balance REAL DEFAULT 0,
      address TEXT,
      notes TEXT,
      cloud_id TEXT,
      source_device_id TEXT,
      updated_at TEXT
    );`,

    // 3. Suppliers table
    `CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      balance REAL DEFAULT 0,
      company TEXT,
      notes TEXT
    );`,

    // 4. Sales table
    `CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER,
      customer_name TEXT,
      total_amount REAL,
      discount REAL,
      paid_amount REAL,
      remaining_amount REAL,
      payment_status TEXT,
      payment_type TEXT,
      created_at TEXT,
      notes TEXT,
      previous_balance REAL,
      new_balance REAL,
      cash_basis_tracking INTEGER DEFAULT 0,
      collected_amount REAL,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 5. Sale Items table
    `CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY,
      sale_id INTEGER,
      product_id INTEGER,
      quantity REAL,
      price_at_sale REAL
    );`,

    // 6. Debts table
    `CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER,
      sale_id INTEGER,
      amount REAL,
      type TEXT,
      created_at TEXT,
      notes TEXT,
      previous_balance REAL,
      new_balance REAL,
      is_non_cash INTEGER DEFAULT 0,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 7. Suppliers payments table
    `CREATE TABLE IF NOT EXISTS supplier_payments (
      id INTEGER PRIMARY KEY,
      supplier_id INTEGER,
      amount REAL,
      payment_date TEXT,
      notes TEXT,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 8. Cash Withdrawals table
    `CREATE TABLE IF NOT EXISTS cash_withdrawals (
      id INTEGER PRIMARY KEY,
      amount REAL,
      by_whom TEXT,
      reason TEXT,
      created_at TEXT,
      is_repaid INTEGER DEFAULT 0,
      repay_date TEXT,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 9. Notes table
    `CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      title TEXT,
      content TEXT,
      created_at TEXT,
      reminder_date TEXT,
      is_completed INTEGER DEFAULT 0,
      priority TEXT,
      category TEXT,
      color_tag TEXT,
      calculated_total REAL,
      checklist TEXT,
      is_pinned INTEGER DEFAULT 0,
      paper_style TEXT,
      font_size TEXT,
      text_align TEXT,
      font_family TEXT,
      line_height TEXT,
      border_style TEXT,
      auto_sum INTEGER DEFAULT 0
    );`,

    // 10. Settings table
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );`,

    // 11. Sales Settlements table
    `CREATE TABLE IF NOT EXISTS sales_settlements (
      id INTEGER PRIMARY KEY,
      total_sales REAL,
      delivered_amount REAL,
      difference REAL,
      created_at TEXT,
      notes TEXT,
      cash_withdrawals REAL,
      opening_float REAL,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 12. Expenses table
    `CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY,
      title TEXT,
      category TEXT,
      amount REAL,
      date TEXT,
      payment_method TEXT,
      cash_box_id INTEGER,
      notes TEXT,
      created_at TEXT,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 13. Sale Refunds table
    `CREATE TABLE IF NOT EXISTS sale_refunds (
      id INTEGER PRIMARY KEY,
      sale_id INTEGER,
      customer_id INTEGER,
      customer_name TEXT,
      total_amount REAL,
      payment_type TEXT,
      refunded_cash_amount REAL,
      checkout_cash_amount REAL,
      sale_linked_excess_cash REAL,
      extra_cash_reversed REAL,
      refunded_debt_amount REAL,
      sale_created_at TEXT,
      refunded_at TEXT,
      notes TEXT,
      cash_box_id INTEGER,
      user_id INTEGER,
      user_name TEXT
    );`,

    // 14. Cash Boxes table
    `CREATE TABLE IF NOT EXISTS cash_boxes (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT,
      box_type TEXT,
      opening_balance REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      notes TEXT,
      assigned_user_id INTEGER,
      sales_ceiling REAL,
      remittance_ceiling REAL,
      require_approval_above REAL,
      cloud_id TEXT,
      updated_at TEXT,
      created_at TEXT
    );`,

    // 15. Cash Box Transfers table
    `CREATE TABLE IF NOT EXISTS cash_box_transfers (
      id INTEGER PRIMARY KEY,
      from_cash_box_id INTEGER,
      to_cash_box_id INTEGER,
      amount REAL,
      notes TEXT,
      created_by TEXT,
      user_id INTEGER,
      voucher_number TEXT,
      approval_status TEXT,
      approved_by TEXT,
      approved_at TEXT,
      rejection_reason TEXT,
      cloud_id TEXT,
      created_at TEXT
    );`,

    // 16. App Users table
    `CREATE TABLE IF NOT EXISTS app_users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT,
      google_email TEXT,
      role TEXT,
      role_template TEXT,
      action_permissions TEXT,
      pin_hash TEXT,
      password_hash TEXT,
      assigned_cash_box_id INTEGER,
      can_switch_cash_box INTEGER DEFAULT 0,
      can_transfer_between_boxes INTEGER DEFAULT 1,
      can_settle_cash_box INTEGER DEFAULT 1,
      assigned_sales_ceiling REAL,
      assigned_remittance_ceiling REAL,
      offline_stock_only INTEGER DEFAULT 0,
      require_approval_for_vouchers INTEGER DEFAULT 1,
      require_approval_for_transfers INTEGER DEFAULT 1,
      workspace_id TEXT,
      cloud_id TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT
    );`,

    // 17. Vouchers table
    `CREATE TABLE IF NOT EXISTS vouchers (
      id INTEGER PRIMARY KEY,
      voucher_number TEXT,
      voucher_type TEXT,
      target_type TEXT,
      party_name TEXT,
      party_id INTEGER,
      party_phone TEXT,
      amount REAL,
      cash_box_id INTEGER,
      target_cash_box_id INTEGER,
      payment_method TEXT,
      notes TEXT,
      user_id INTEGER,
      user_name TEXT,
      approval_status TEXT,
      approved_by TEXT,
      approved_at TEXT,
      rejection_reason TEXT,
      affects_cash_box_directly INTEGER DEFAULT 0,
      source_table TEXT,
      source_id INTEGER,
      cloud_id TEXT,
      created_at TEXT
    );`,

    // 18. Stock Transfers table
    `CREATE TABLE IF NOT EXISTS stock_transfers (
      id INTEGER PRIMARY KEY,
      transfer_number TEXT,
      product_id INTEGER,
      product_name TEXT,
      quantity REAL,
      from_location TEXT,
      to_location TEXT,
      from_user_id INTEGER,
      to_user_id INTEGER,
      to_user_name TEXT,
      notes TEXT,
      requested_by TEXT,
      user_id INTEGER,
      approval_status TEXT,
      approved_by TEXT,
      approved_at TEXT,
      rejection_reason TEXT,
      cloud_id TEXT,
      created_at TEXT
    );`,

    // 19. Stock Allocations table
    `CREATE TABLE IF NOT EXISTS stock_allocations (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      user_name TEXT,
      product_id INTEGER,
      product_name TEXT,
      allocated_quantity REAL,
      updated_at TEXT
    );`,

    // 20. Inventory Logs table
    `CREATE TABLE IF NOT EXISTS inventory_logs (
      id INTEGER PRIMARY KEY,
      product_id INTEGER,
      product_name TEXT,
      old_quantity REAL,
      new_quantity REAL,
      change_amount REAL,
      reason TEXT,
      type TEXT,
      notes TEXT,
      created_at TEXT
    );`,

    // 21. Sync Audit Log table
    `CREATE TABLE IF NOT EXISTS sync_audit_log (
      id INTEGER PRIMARY KEY,
      entityType TEXT,
      entityId TEXT,
      recordLabel TEXT,
      action TEXT,
      winnerSource TEXT,
      localUpdatedAt TEXT,
      cloudUpdatedAt TEXT,
      summary TEXT,
      previousSnapshot TEXT,
      winningSnapshot TEXT,
      sourceDeviceId TEXT,
      userName TEXT,
      createdAt TEXT
    );`
  ];

  for (const query of queries) {
    try {
      await sqliteDb.execute(query);
    } catch (err) {
      console.error('Error creating SQLite table with query:', query, err);
    }
  }

  // Safe schema migrations for existing SQLite databases created before v21
  const migrations = [
    `ALTER TABLE sales ADD COLUMN customer_name TEXT;`,
    `ALTER TABLE sales ADD COLUMN discount REAL;`,
    `ALTER TABLE sales ADD COLUMN cash_basis_tracking INTEGER DEFAULT 0;`,
    `ALTER TABLE sales ADD COLUMN collected_amount REAL;`,
    `ALTER TABLE sales ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE sales ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE sales ADD COLUMN user_name TEXT;`,
    `ALTER TABLE debts ADD COLUMN is_non_cash INTEGER DEFAULT 0;`,
    `ALTER TABLE debts ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE debts ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE debts ADD COLUMN user_name TEXT;`,
    `ALTER TABLE supplier_payments ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE supplier_payments ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE supplier_payments ADD COLUMN user_name TEXT;`,
    `ALTER TABLE cash_withdrawals ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE cash_withdrawals ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE cash_withdrawals ADD COLUMN user_name TEXT;`,
    `ALTER TABLE sales_settlements ADD COLUMN opening_float REAL;`,
    `ALTER TABLE sales_settlements ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE sales_settlements ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE sales_settlements ADD COLUMN user_name TEXT;`,
    `ALTER TABLE expenses ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE expenses ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE expenses ADD COLUMN user_name TEXT;`,
    `ALTER TABLE sale_refunds ADD COLUMN cash_box_id INTEGER;`,
    `ALTER TABLE sale_refunds ADD COLUMN user_id INTEGER;`,
    `ALTER TABLE sale_refunds ADD COLUMN user_name TEXT;`,
    `ALTER TABLE products ADD COLUMN min_stock REAL;`,
    `ALTER TABLE products ADD COLUMN min_stock_alert REAL;`,
    `ALTER TABLE products ADD COLUMN cloud_id TEXT;`,
    `ALTER TABLE products ADD COLUMN source_device_id TEXT;`,
    `ALTER TABLE products ADD COLUMN updated_at TEXT;`,
    `ALTER TABLE customers ADD COLUMN address TEXT;`,
    `ALTER TABLE customers ADD COLUMN notes TEXT;`,
    `ALTER TABLE customers ADD COLUMN cloud_id TEXT;`,
    `ALTER TABLE customers ADD COLUMN source_device_id TEXT;`,
    `ALTER TABLE customers ADD COLUMN updated_at TEXT;`,
    `ALTER TABLE cash_boxes ADD COLUMN assigned_user_id INTEGER;`,
    `ALTER TABLE cash_boxes ADD COLUMN sales_ceiling REAL;`,
    `ALTER TABLE cash_boxes ADD COLUMN remittance_ceiling REAL;`,
    `ALTER TABLE cash_boxes ADD COLUMN require_approval_above REAL;`,
    `ALTER TABLE cash_boxes ADD COLUMN cloud_id TEXT;`,
    `ALTER TABLE cash_boxes ADD COLUMN updated_at TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN voucher_number TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN approval_status TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN approved_by TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN approved_at TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN rejection_reason TEXT;`,
    `ALTER TABLE cash_box_transfers ADD COLUMN cloud_id TEXT;`,
    `ALTER TABLE app_users ADD COLUMN username TEXT;`,
    `ALTER TABLE app_users ADD COLUMN google_email TEXT;`,
    `ALTER TABLE app_users ADD COLUMN role_template TEXT;`,
    `ALTER TABLE app_users ADD COLUMN action_permissions TEXT;`,
    `ALTER TABLE app_users ADD COLUMN password_hash TEXT;`,
    `ALTER TABLE app_users ADD COLUMN assigned_sales_ceiling REAL;`,
    `ALTER TABLE app_users ADD COLUMN assigned_remittance_ceiling REAL;`,
    `ALTER TABLE app_users ADD COLUMN offline_stock_only INTEGER DEFAULT 0;`,
    `ALTER TABLE app_users ADD COLUMN require_approval_for_vouchers INTEGER DEFAULT 1;`,
    `ALTER TABLE app_users ADD COLUMN require_approval_for_transfers INTEGER DEFAULT 1;`,
    `ALTER TABLE app_users ADD COLUMN workspace_id TEXT;`,
    `ALTER TABLE app_users ADD COLUMN cloud_id TEXT;`,
    `ALTER TABLE suppliers ADD COLUMN company TEXT;`,
    `ALTER TABLE suppliers ADD COLUMN notes TEXT;`,
    `ALTER TABLE notes ADD COLUMN category TEXT;`,
    `ALTER TABLE notes ADD COLUMN color_tag TEXT;`,
    `ALTER TABLE notes ADD COLUMN calculated_total REAL;`,
    `ALTER TABLE notes ADD COLUMN checklist TEXT;`,
    `ALTER TABLE notes ADD COLUMN is_pinned INTEGER DEFAULT 0;`,
    `ALTER TABLE notes ADD COLUMN paper_style TEXT;`,
    `ALTER TABLE notes ADD COLUMN font_size TEXT;`,
    `ALTER TABLE notes ADD COLUMN text_align TEXT;`,
    `ALTER TABLE notes ADD COLUMN font_family TEXT;`,
    `ALTER TABLE notes ADD COLUMN line_height TEXT;`,
    `ALTER TABLE notes ADD COLUMN border_style TEXT;`,
    `ALTER TABLE notes ADD COLUMN auto_sum INTEGER DEFAULT 0;`
  ];

  for (const mig of migrations) {
    try {
      await sqliteDb.execute(mig);
    } catch {
      // Column already exists; ignore safely
    }
  }
  
  console.log('✅ Mirrored SQLite tables successfully verified/created.');
}

async function countSQLiteCoreRows(): Promise<number> {
  if (!sqliteDb) return 0;
  let total = 0;
  for (const t of ['products', 'customers', 'sales', 'vouchers']) {
    try {
      const res = await sqliteDb.query(`SELECT COUNT(*) as count FROM ${t};`);
      total += Number(res?.values?.[0]?.count || 0);
    } catch {}
  }
  return total;
}

/**
 * Handles two-way synchronization on startup to ensure data consistency
 */
async function performInitialDataSync(): Promise<void> {
  if (!sqliteDb || isSyncing) return;
  isSyncing = true;
  
  try {
    console.log('🔄 Checking SQLite vs Dexie database synchronization...');

    const sqliteCount = await countSQLiteCoreRows();
    const dexieCount =
      (await db.products.count()) +
      (await db.customers.count()) +
      (await db.sales.count()) +
      (db.vouchers ? await db.vouchers.count() : 0);

    console.log(`📊 Core Records Count - SQLite: ${sqliteCount}, Dexie (IndexedDB): ${dexieCount}`);

    if (sqliteCount > 0 && dexieCount === 0) {
      // SCENARIO A: The user cleared the WebView app cache, so Dexie is empty, but native SQLite still has the data!
      console.log('🚨 SCENARIO A: App cache was cleared! Restoring IndexedDB from native SQLite database...');
      await restoreDexieFromSQLite();
      console.log('🎉 Successfully restored entire system state from SQLite!');
    } else if (dexieCount > 0 && sqliteCount === 0) {
      // SCENARIO B: Brand new APK installation or first time sync. Populate SQLite with existing Dexie data.
      console.log('📥 SCENARIO B: SQLite is empty! Exporting entire IndexedDB database to native SQLite file...');
      await backupDexieToSQLite();
      console.log('🎉 Successfully backed up entire IndexedDB to SQLite!');
    } else {
      // SCENARIO C: Both contain data. Refresh SQLite mirror cleanly so Dexie stays the unified local source of truth.
      console.log('⚖️ Both databases contain data. Refreshing SQLite mirror and linking real-time hooks.');
      await backupDexieToSQLite();
    }
  } catch (error) {
    console.error('❌ Data synchronization failed on startup:', error);
  } finally {
    isSyncing = false;
  }
}

/**
 * Restores IndexedDB (Dexie) with native SQLite data
 */
async function restoreDexieFromSQLite(): Promise<void> {
  const tablesToRestore = [
    { name: 'products', dexieTable: db.products },
    { name: 'customers', dexieTable: db.customers },
    { name: 'suppliers', dexieTable: db.suppliers },
    { name: 'sales', dexieTable: db.sales },
    { name: 'sale_items', dexieTable: db.saleItems },
    { name: 'debts', dexieTable: db.debts },
    { name: 'supplier_payments', dexieTable: db.supplierPayments },
    { name: 'cash_withdrawals', dexieTable: db.cashWithdrawals },
    { name: 'notes', dexieTable: db.notes },
    { name: 'sales_settlements', dexieTable: db.salesSettlements },
    { name: 'expenses', dexieTable: db.expenses },
    { name: 'sale_refunds', dexieTable: db.saleRefunds },
    { name: 'cash_boxes', dexieTable: db.cashBoxes },
    { name: 'cash_box_transfers', dexieTable: db.cashBoxTransfers },
    { name: 'app_users', dexieTable: db.appUsers },
    { name: 'vouchers', dexieTable: db.vouchers },
    { name: 'stock_transfers', dexieTable: db.stockTransfers },
    { name: 'stock_allocations', dexieTable: db.stockAllocations },
    { name: 'inventory_logs', dexieTable: db.inventoryLogs },
    { name: 'sync_audit_log', dexieTable: db.syncAuditLog }
  ];

  for (const table of tablesToRestore) {
    try {
      if (!table.dexieTable) continue;
      const result = await sqliteDb.query(`SELECT * FROM ${table.name};`);
      const rows = result?.values || [];
      
      if (rows.length > 0) {
        // Clear existing local cache to prevent duplicate keys
        await (table.dexieTable as any).clear();
        
        // Transform boolean types and JSON columns stored in SQLite back to JS types
        const parsedRows = rows.map((row: any) => {
          const item = { ...row };
          if ('is_completed' in item) item.is_completed = item.is_completed === 1;
          if ('is_repaid' in item) item.is_repaid = item.is_repaid === 1;
          if ('is_non_cash' in item) item.is_non_cash = item.is_non_cash === 1;
          if ('cash_basis_tracking' in item) item.cash_basis_tracking = item.cash_basis_tracking === 1;
          if ('is_default' in item) item.is_default = item.is_default === 1;
          if ('is_active' in item) item.is_active = item.is_active === 1;
          if ('can_switch_cash_box' in item) item.can_switch_cash_box = item.can_switch_cash_box === 1;
          if ('can_transfer_between_boxes' in item) item.can_transfer_between_boxes = item.can_transfer_between_boxes === 1;
          if ('can_settle_cash_box' in item) item.can_settle_cash_box = item.can_settle_cash_box === 1;
          if ('offline_stock_only' in item) item.offline_stock_only = item.offline_stock_only === 1;
          if ('require_approval_for_vouchers' in item) item.require_approval_for_vouchers = item.require_approval_for_vouchers === 1;
          if ('require_approval_for_transfers' in item) item.require_approval_for_transfers = item.require_approval_for_transfers === 1;
          if ('affects_cash_box_directly' in item) item.affects_cash_box_directly = item.affects_cash_box_directly === 1;
          if ('is_pinned' in item) item.is_pinned = item.is_pinned === 1;
          if ('auto_sum' in item) item.auto_sum = item.auto_sum === 1;
          if (typeof item.checklist === 'string' && item.checklist) {
            try { item.checklist = JSON.parse(item.checklist); } catch { item.checklist = undefined; }
          }
          if (typeof item.action_permissions === 'string' && item.action_permissions) {
            try { item.action_permissions = JSON.parse(item.action_permissions); } catch { item.action_permissions = undefined; }
          }
          return item;
        });
        
        await (table.dexieTable as any).bulkAdd(parsedRows);
        console.log(`✅ Restored table [${table.name}] with ${rows.length} records into Dexie.`);
      }
    } catch (err) {
      console.error(`Failed to restore table ${table.name}:`, err);
    }
  }

  // Restore settings separately (key-value structure)
  try {
    const settingsResult = await sqliteDb.query(`SELECT * FROM settings;`);
    const rows = settingsResult?.values || [];
    if (rows.length > 0) {
      await db.settings.clear();
      for (const row of rows) {
        await db.settings.add({
          key: row.key,
          value: JSON.parse(row.value)
        });
      }
      console.log('✅ Restored system settings successfully.');
    }
  } catch (err) {
    console.error('Failed to restore settings:', err);
  }

  // Ensure default main cash box exists after restore (for pre-v19 backups)
  try {
    await ensureDefaultMainCashBox();
  } catch (err) {
    console.error('Failed to ensure default main cash box after restore:', err);
  }
}

/**
 * Backs up entire IndexedDB to native SQLite file
 */
async function backupDexieToSQLite(): Promise<void> {
  // Products
  const products = await db.products.toArray();
  for (const item of products) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO products (id, name, cost_price, sale_price, stock_quantity, category, barcode, unit, min_stock, min_stock_alert, supplier_id, production_date, expiration_date, cloud_id, source_device_id, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.name, item.cost_price, item.sale_price, item.stock_quantity, item.category, item.barcode, item.unit, item.min_stock ?? null, item.min_stock_alert ?? null, item.supplier_id, item.production_date, item.expiration_date, item.cloud_id, item.source_device_id ?? null, item.updated_at]
    );
  }

  // Customers
  const customers = await db.customers.toArray();
  for (const item of customers) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO customers (id, name, phone, balance, address, notes, cloud_id, source_device_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.name, item.phone, item.balance, item.address ?? null, item.notes ?? null, item.cloud_id, item.source_device_id ?? null, item.updated_at]
    );
  }

  // Suppliers
  const suppliers = await db.suppliers.toArray();
  for (const item of suppliers) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO suppliers (id, name, phone, balance, company, notes) VALUES (?, ?, ?, ?, ?, ?);`,
      [item.id, item.name, item.phone, item.balance, item.company ?? null, item.notes ?? null]
    );
  }

  // Sales
  const sales = await db.sales.toArray();
  for (const item of sales) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO sales (id, customer_id, customer_name, total_amount, discount, paid_amount, remaining_amount, payment_status, payment_type, created_at, notes, previous_balance, new_balance, cash_basis_tracking, collected_amount, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.customer_id, item.customer_name, item.total_amount, item.discount, item.paid_amount, item.remaining_amount, item.payment_status, item.payment_type, item.created_at, item.notes, item.previous_balance, item.new_balance, item.cash_basis_tracking ? 1 : 0, item.collected_amount, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Sale Items
  const saleItems = await db.saleItems.toArray();
  for (const item of saleItems) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO sale_items (id, sale_id, product_id, quantity, price_at_sale) VALUES (?, ?, ?, ?, ?);`,
      [item.id, item.sale_id, item.product_id, item.quantity, item.price_at_sale]
    );
  }

  // Debts
  const debts = await db.debts.toArray();
  for (const item of debts) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO debts (id, customer_id, sale_id, amount, type, created_at, notes, previous_balance, new_balance, is_non_cash, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.customer_id, item.sale_id, item.amount, item.type, item.created_at, item.notes, item.previous_balance, item.new_balance, item.is_non_cash ? 1 : 0, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Supplier Payments
  const supplierPayments = await db.supplierPayments.toArray();
  for (const item of supplierPayments) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO supplier_payments (id, supplier_id, amount, payment_date, notes, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.supplier_id, item.amount, item.payment_date, item.notes, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Cash Withdrawals
  const withdrawals = await db.cashWithdrawals.toArray();
  for (const item of withdrawals) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO cash_withdrawals (id, amount, by_whom, reason, created_at, is_repaid, repay_date, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.amount, item.by_whom, item.reason, item.created_at, item.is_repaid ? 1 : 0, item.repay_date, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Notes
  const notes = await db.notes.toArray();
  for (const item of notes) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO notes (id, title, content, created_at, reminder_date, is_completed, priority, category, color_tag, calculated_total, checklist, is_pinned, paper_style, font_size, text_align, font_family, line_height, border_style, auto_sum) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.title, item.content, item.created_at, item.reminder_date, item.is_completed ? 1 : 0, item.priority, item.category ?? null, item.color_tag ?? null, item.calculated_total ?? null, item.checklist ? JSON.stringify(item.checklist) : null, item.is_pinned ? 1 : 0, item.paper_style ?? null, item.font_size ?? null, item.text_align ?? null, item.font_family ?? null, item.line_height ?? null, item.border_style ?? null, item.auto_sum ? 1 : 0]
    );
  }

  // Sales Settlements
  const settlements = await db.salesSettlements.toArray();
  for (const item of settlements) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO sales_settlements (id, total_sales, delivered_amount, difference, created_at, notes, cash_withdrawals, opening_float, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.total_sales, item.delivered_amount, item.difference, item.created_at, item.notes, item.cash_withdrawals, item.opening_float, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Expenses
  const expenses = await db.expenses.toArray();
  for (const item of expenses) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO expenses (id, title, category, amount, date, payment_method, cash_box_id, notes, created_at, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.title, item.category, item.amount, item.date, item.payment_method, item.cash_box_id, item.notes, item.created_at, item.user_id, item.user_name]
    );
  }

  // Sale Refunds
  const saleRefunds = await db.saleRefunds.toArray();
  for (const item of saleRefunds) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO sale_refunds (id, sale_id, customer_id, customer_name, total_amount, payment_type, refunded_cash_amount, checkout_cash_amount, sale_linked_excess_cash, extra_cash_reversed, refunded_debt_amount, sale_created_at, refunded_at, notes, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.sale_id, item.customer_id, item.customer_name, item.total_amount, item.payment_type, item.refunded_cash_amount, item.checkout_cash_amount, item.sale_linked_excess_cash, item.extra_cash_reversed, item.refunded_debt_amount, item.sale_created_at, item.refunded_at, item.notes, item.cash_box_id, item.user_id, item.user_name]
    );
  }

  // Cash Boxes
  if (db.cashBoxes) {
    const cashBoxes = await db.cashBoxes.toArray();
    for (const item of cashBoxes) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO cash_boxes (id, name, code, box_type, opening_balance, is_default, is_active, notes, assigned_user_id, sales_ceiling, remittance_ceiling, require_approval_above, cloud_id, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.name, item.code, item.box_type, item.opening_balance ?? 0, item.is_default ? 1 : 0, item.is_active ? 1 : 0, item.notes, item.assigned_user_id ?? null, item.sales_ceiling ?? null, item.remittance_ceiling ?? null, item.require_approval_above ?? null, item.cloud_id ?? null, item.updated_at ?? null, item.created_at]
      );
    }
  }

  // Cash Box Transfers
  if (db.cashBoxTransfers) {
    const transfers = await db.cashBoxTransfers.toArray();
    for (const item of transfers) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO cash_box_transfers (id, from_cash_box_id, to_cash_box_id, amount, notes, created_by, user_id, voucher_number, approval_status, approved_by, approved_at, rejection_reason, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.from_cash_box_id, item.to_cash_box_id, item.amount, item.notes, item.created_by, item.user_id, item.voucher_number ?? null, item.approval_status ?? null, item.approved_by ?? null, item.approved_at ?? null, item.rejection_reason ?? null, item.cloud_id ?? null, item.created_at]
      );
    }
  }

  // App Users
  if (db.appUsers) {
    const users = await db.appUsers.toArray();
    for (const item of users) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO app_users (id, name, username, google_email, role, role_template, action_permissions, pin_hash, password_hash, assigned_cash_box_id, can_switch_cash_box, can_transfer_between_boxes, can_settle_cash_box, assigned_sales_ceiling, assigned_remittance_ceiling, offline_stock_only, require_approval_for_vouchers, require_approval_for_transfers, workspace_id, cloud_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.name, item.username ?? null, item.google_email ?? null, item.role, item.role_template ?? null, item.action_permissions ? JSON.stringify(item.action_permissions) : null, item.pin_hash, item.password_hash ?? null, item.assigned_cash_box_id, item.can_switch_cash_box ? 1 : 0, item.can_transfer_between_boxes ? 1 : 0, item.can_settle_cash_box ? 1 : 0, item.assigned_sales_ceiling ?? null, item.assigned_remittance_ceiling ?? null, item.offline_stock_only ? 1 : 0, item.require_approval_for_vouchers !== false ? 1 : 0, item.require_approval_for_transfers !== false ? 1 : 0, item.workspace_id ?? null, item.cloud_id ?? null, item.is_active ? 1 : 0, item.created_at]
      );
    }
  }

  // Vouchers
  if (db.vouchers) {
    const vouchers = await db.vouchers.toArray();
    for (const item of vouchers) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO vouchers (id, voucher_number, voucher_type, target_type, party_name, party_id, party_phone, amount, cash_box_id, target_cash_box_id, payment_method, notes, user_id, user_name, approval_status, approved_by, approved_at, rejection_reason, affects_cash_box_directly, source_table, source_id, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.voucher_number, item.voucher_type, item.target_type, item.party_name, item.party_id ?? null, item.party_phone ?? null, item.amount, item.cash_box_id, item.target_cash_box_id ?? null, item.payment_method ?? null, item.notes ?? null, item.user_id ?? null, item.user_name ?? null, item.approval_status, item.approved_by ?? null, item.approved_at ?? null, item.rejection_reason ?? null, item.affects_cash_box_directly ? 1 : 0, item.source_table ?? null, item.source_id ?? null, item.cloud_id ?? null, item.created_at]
      );
    }
  }

  // Stock Transfers
  if (db.stockTransfers) {
    const stockTransfers = await db.stockTransfers.toArray();
    for (const item of stockTransfers) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO stock_transfers (id, transfer_number, product_id, product_name, quantity, from_location, to_location, from_user_id, to_user_id, to_user_name, notes, requested_by, user_id, approval_status, approved_by, approved_at, rejection_reason, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.transfer_number, item.product_id, item.product_name, item.quantity, item.from_location, item.to_location, item.from_user_id ?? null, item.to_user_id ?? null, item.to_user_name ?? null, item.notes ?? null, item.requested_by ?? null, item.user_id ?? null, item.approval_status, item.approved_by ?? null, item.approved_at ?? null, item.rejection_reason ?? null, item.cloud_id ?? null, item.created_at]
      );
    }
  }

  // Stock Allocations
  if (db.stockAllocations) {
    const allocs = await db.stockAllocations.toArray();
    for (const item of allocs) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO stock_allocations (id, user_id, user_name, product_id, product_name, allocated_quantity, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.user_id, item.user_name ?? null, item.product_id, item.product_name ?? null, item.allocated_quantity, item.updated_at]
      );
    }
  }

  // Inventory Logs
  if (db.inventoryLogs) {
    const logs = await db.inventoryLogs.toArray();
    for (const item of logs) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO inventory_logs (id, product_id, product_name, old_quantity, new_quantity, change_amount, reason, type, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.product_id, item.product_name ?? null, item.old_quantity ?? null, item.new_quantity ?? null, item.change_amount, item.reason, item.type ?? null, item.notes ?? null, item.created_at]
      );
    }
  }

  // Sync Audit Log
  if (db.syncAuditLog) {
    const auditLogs = await db.syncAuditLog.toArray();
    for (const item of auditLogs) {
      await runSQLiteQuery(
        `INSERT OR REPLACE INTO sync_audit_log (id, entityType, entityId, recordLabel, action, winnerSource, localUpdatedAt, cloudUpdatedAt, summary, previousSnapshot, winningSnapshot, sourceDeviceId, userName, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [item.id, item.entityType, item.entityId, item.recordLabel, item.action, item.winnerSource, item.localUpdatedAt ?? null, item.cloudUpdatedAt ?? null, item.summary, item.previousSnapshot ?? null, item.winningSnapshot ?? null, item.sourceDeviceId ?? null, item.userName ?? null, item.createdAt]
      );
    }
  }

  // Settings (key-value serialization)
  const settings = await db.settings.toArray();
  for (const item of settings) {
    await runSQLiteQuery(
      `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);`,
      [item.key, JSON.stringify(item.value)]
    );
  }
}

/**
 * Registers real-time write hooks on Dexie tables so that any add/update/delete
 * automatically replicates to SQLite instantly.
 */
function registerDexieSyncHooks(): void {
  if (hooksRegistered) return;
  hooksRegistered = true;

  // Products Sync
  db.products.hook('creating', (primaryKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO products (id, name, cost_price, sale_price, stock_quantity, category, barcode, unit, min_stock, min_stock_alert, supplier_id, production_date, expiration_date, cloud_id, source_device_id, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primaryKey || obj.id, obj.name, obj.cost_price, obj.sale_price, obj.stock_quantity, obj.category, obj.barcode, obj.unit, obj.min_stock ?? null, obj.min_stock_alert ?? null, obj.supplier_id, obj.production_date, obj.expiration_date, obj.cloud_id, obj.source_device_id ?? null, obj.updated_at]
    );
  });
  db.products.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE products SET name = ?, cost_price = ?, sale_price = ?, stock_quantity = ?, category = ?, barcode = ?, unit = ?, min_stock = ?, min_stock_alert = ?, supplier_id = ?, production_date = ?, expiration_date = ?, cloud_id = ?, source_device_id = ?, updated_at = ? 
       WHERE id = ?;`,
      [merged.name, merged.cost_price, merged.sale_price, merged.stock_quantity, merged.category, merged.barcode, merged.unit, merged.min_stock ?? null, merged.min_stock_alert ?? null, merged.supplier_id, merged.production_date, merged.expiration_date, merged.cloud_id, merged.source_device_id ?? null, merged.updated_at, primKey]
    );
  });
  db.products.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM products WHERE id = ?;`, [primKey]);
  });

  // Customers Sync
  db.customers.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO customers (id, name, phone, balance, address, notes, cloud_id, source_device_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`, [primKey || obj.id, obj.name, obj.phone, obj.balance, obj.address ?? null, obj.notes ?? null, obj.cloud_id, obj.source_device_id ?? null, obj.updated_at]);
  });
  db.customers.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(`UPDATE customers SET name = ?, phone = ?, balance = ?, address = ?, notes = ?, cloud_id = ?, source_device_id = ?, updated_at = ? WHERE id = ?;`, [merged.name, merged.phone, merged.balance, merged.address ?? null, merged.notes ?? null, merged.cloud_id, merged.source_device_id ?? null, merged.updated_at, primKey]);
  });
  db.customers.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM customers WHERE id = ?;`, [primKey]);
  });

  // Suppliers Sync
  db.suppliers.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO suppliers (id, name, phone, balance, company, notes) VALUES (?, ?, ?, ?, ?, ?);`, [primKey || obj.id, obj.name, obj.phone, obj.balance, obj.company ?? null, obj.notes ?? null]);
  });
  db.suppliers.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(`UPDATE suppliers SET name = ?, phone = ?, balance = ?, company = ?, notes = ? WHERE id = ?;`, [merged.name, merged.phone, merged.balance, merged.company ?? null, merged.notes ?? null, primKey]);
  });
  db.suppliers.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM suppliers WHERE id = ?;`, [primKey]);
  });

  // Sales Sync
  db.sales.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO sales (id, customer_id, customer_name, total_amount, discount, paid_amount, remaining_amount, payment_status, payment_type, created_at, notes, previous_balance, new_balance, cash_basis_tracking, collected_amount, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.customer_id, obj.customer_name, obj.total_amount, obj.discount, obj.paid_amount, obj.remaining_amount, obj.payment_status, obj.payment_type, obj.created_at, obj.notes, obj.previous_balance, obj.new_balance, obj.cash_basis_tracking ? 1 : 0, obj.collected_amount, obj.cash_box_id, obj.user_id, obj.user_name]
    );
  });
  db.sales.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE sales SET customer_id = ?, customer_name = ?, total_amount = ?, discount = ?, paid_amount = ?, remaining_amount = ?, payment_status = ?, payment_type = ?, created_at = ?, notes = ?, previous_balance = ?, new_balance = ?, cash_basis_tracking = ?, collected_amount = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`,
      [merged.customer_id, merged.customer_name, merged.total_amount, merged.discount, merged.paid_amount, merged.remaining_amount, merged.payment_status, merged.payment_type, merged.created_at, merged.notes, merged.previous_balance, merged.new_balance, merged.cash_basis_tracking ? 1 : 0, merged.collected_amount, merged.cash_box_id, merged.user_id, merged.user_name, primKey]
    );
  });
  db.sales.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM sales WHERE id = ?;`, [primKey]);
  });

  // Sale Items Sync
  db.saleItems.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO sale_items (id, sale_id, product_id, quantity, price_at_sale) VALUES (?, ?, ?, ?, ?);`, [primKey || obj.id, obj.sale_id, obj.product_id, obj.quantity, obj.price_at_sale]);
  });
  db.saleItems.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(`UPDATE sale_items SET sale_id = ?, product_id = ?, quantity = ?, price_at_sale = ? WHERE id = ?;`, [merged.sale_id, merged.product_id, merged.quantity, merged.price_at_sale, primKey]);
  });
  db.saleItems.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM sale_items WHERE id = ?;`, [primKey]);
  });

  // Debts Sync
  db.debts.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO debts (id, customer_id, sale_id, amount, type, created_at, notes, previous_balance, new_balance, is_non_cash, cash_box_id, user_id, user_name) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.customer_id, obj.sale_id, obj.amount, obj.type, obj.created_at, obj.notes, obj.previous_balance, obj.new_balance, obj.is_non_cash ? 1 : 0, obj.cash_box_id, obj.user_id, obj.user_name]
    );
  });
  db.debts.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE debts SET customer_id = ?, sale_id = ?, amount = ?, type = ?, created_at = ?, notes = ?, previous_balance = ?, new_balance = ?, is_non_cash = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`,
      [merged.customer_id, merged.sale_id, merged.amount, merged.type, merged.created_at, merged.notes, merged.previous_balance, merged.new_balance, merged.is_non_cash ? 1 : 0, merged.cash_box_id, merged.user_id, merged.user_name, primKey]
    );
  });
  db.debts.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM debts WHERE id = ?;`, [primKey]);
  });

  // Supplier Payments Sync
  db.supplierPayments.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO supplier_payments (id, supplier_id, amount, payment_date, notes, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`, [primKey || obj.id, obj.supplier_id, obj.amount, obj.payment_date, obj.notes, obj.cash_box_id, obj.user_id, obj.user_name]);
  });
  db.supplierPayments.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(`UPDATE supplier_payments SET supplier_id = ?, amount = ?, payment_date = ?, notes = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`, [merged.supplier_id, merged.amount, merged.payment_date, merged.notes, merged.cash_box_id, merged.user_id, merged.user_name, primKey]);
  });
  db.supplierPayments.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM supplier_payments WHERE id = ?;`, [primKey]);
  });

  // Cash Withdrawals Sync
  db.cashWithdrawals.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO cash_withdrawals (id, amount, by_whom, reason, created_at, is_repaid, repay_date, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`, [primKey || obj.id, obj.amount, obj.by_whom, obj.reason, obj.created_at, obj.is_repaid ? 1 : 0, obj.repay_date, obj.cash_box_id, obj.user_id, obj.user_name]);
  });
  db.cashWithdrawals.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(`UPDATE cash_withdrawals SET amount = ?, by_whom = ?, reason = ?, created_at = ?, is_repaid = ?, repay_date = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`, [merged.amount, merged.by_whom, merged.reason, merged.created_at, merged.is_repaid ? 1 : 0, merged.repay_date, merged.cash_box_id, merged.user_id, merged.user_name, primKey]);
  });
  db.cashWithdrawals.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM cash_withdrawals WHERE id = ?;`, [primKey]);
  });

  // Sales Settlements Sync
  db.salesSettlements.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO sales_settlements (id, total_sales, delivered_amount, difference, created_at, notes, cash_withdrawals, opening_float, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.total_sales, obj.delivered_amount, obj.difference, obj.created_at, obj.notes, obj.cash_withdrawals, obj.opening_float, obj.cash_box_id, obj.user_id, obj.user_name]
    );
  });
  db.salesSettlements.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE sales_settlements SET total_sales = ?, delivered_amount = ?, difference = ?, created_at = ?, notes = ?, cash_withdrawals = ?, opening_float = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`,
      [merged.total_sales, merged.delivered_amount, merged.difference, merged.created_at, merged.notes, merged.cash_withdrawals, merged.opening_float, merged.cash_box_id, merged.user_id, merged.user_name, primKey]
    );
  });
  db.salesSettlements.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM sales_settlements WHERE id = ?;`, [primKey]);
  });

  // Expenses Sync
  db.expenses.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO expenses (id, title, category, amount, date, payment_method, cash_box_id, notes, created_at, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.title, obj.category, obj.amount, obj.date, obj.payment_method, obj.cash_box_id, obj.notes, obj.created_at, obj.user_id, obj.user_name]
    );
  });
  db.expenses.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE expenses SET title = ?, category = ?, amount = ?, date = ?, payment_method = ?, cash_box_id = ?, notes = ?, created_at = ?, user_id = ?, user_name = ? WHERE id = ?;`,
      [merged.title, merged.category, merged.amount, merged.date, merged.payment_method, merged.cash_box_id, merged.notes, merged.created_at, merged.user_id, merged.user_name, primKey]
    );
  });
  db.expenses.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM expenses WHERE id = ?;`, [primKey]);
  });

  // Sale Refunds Sync
  db.saleRefunds.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO sale_refunds (id, sale_id, customer_id, customer_name, total_amount, payment_type, refunded_cash_amount, checkout_cash_amount, sale_linked_excess_cash, extra_cash_reversed, refunded_debt_amount, sale_created_at, refunded_at, notes, cash_box_id, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.sale_id, obj.customer_id, obj.customer_name, obj.total_amount, obj.payment_type, obj.refunded_cash_amount, obj.checkout_cash_amount, obj.sale_linked_excess_cash, obj.extra_cash_reversed, obj.refunded_debt_amount, obj.sale_created_at, obj.refunded_at, obj.notes, obj.cash_box_id, obj.user_id, obj.user_name]
    );
  });
  db.saleRefunds.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE sale_refunds SET sale_id = ?, customer_id = ?, customer_name = ?, total_amount = ?, payment_type = ?, refunded_cash_amount = ?, checkout_cash_amount = ?, sale_linked_excess_cash = ?, extra_cash_reversed = ?, refunded_debt_amount = ?, sale_created_at = ?, refunded_at = ?, notes = ?, cash_box_id = ?, user_id = ?, user_name = ? WHERE id = ?;`,
      [merged.sale_id, merged.customer_id, merged.customer_name, merged.total_amount, merged.payment_type, merged.refunded_cash_amount, merged.checkout_cash_amount, merged.sale_linked_excess_cash, merged.extra_cash_reversed, merged.refunded_debt_amount, merged.sale_created_at, merged.refunded_at, merged.notes, merged.cash_box_id, merged.user_id, merged.user_name, primKey]
    );
  });
  db.saleRefunds.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM sale_refunds WHERE id = ?;`, [primKey]);
  });

  // Cash Boxes Sync
  if (db.cashBoxes) {
    db.cashBoxes.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO cash_boxes (id, name, code, box_type, opening_balance, is_default, is_active, notes, assigned_user_id, sales_ceiling, remittance_ceiling, require_approval_above, cloud_id, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.name, obj.code, obj.box_type, obj.opening_balance ?? 0, obj.is_default ? 1 : 0, obj.is_active ? 1 : 0, obj.notes, obj.assigned_user_id ?? null, obj.sales_ceiling ?? null, obj.remittance_ceiling ?? null, obj.require_approval_above ?? null, obj.cloud_id ?? null, obj.updated_at ?? null, obj.created_at]
      );
    });
    db.cashBoxes.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE cash_boxes SET name = ?, code = ?, box_type = ?, opening_balance = ?, is_default = ?, is_active = ?, notes = ?, assigned_user_id = ?, sales_ceiling = ?, remittance_ceiling = ?, require_approval_above = ?, cloud_id = ?, updated_at = ?, created_at = ? WHERE id = ?;`,
        [merged.name, merged.code, merged.box_type, merged.opening_balance ?? 0, merged.is_default ? 1 : 0, merged.is_active ? 1 : 0, merged.notes, merged.assigned_user_id ?? null, merged.sales_ceiling ?? null, merged.remittance_ceiling ?? null, merged.require_approval_above ?? null, merged.cloud_id ?? null, merged.updated_at ?? null, merged.created_at, primKey]
      );
    });
    db.cashBoxes.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM cash_boxes WHERE id = ?;`, [primKey]);
    });
  }

  // Cash Box Transfers Sync
  if (db.cashBoxTransfers) {
    db.cashBoxTransfers.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO cash_box_transfers (id, from_cash_box_id, to_cash_box_id, amount, notes, created_by, user_id, voucher_number, approval_status, approved_by, approved_at, rejection_reason, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.from_cash_box_id, obj.to_cash_box_id, obj.amount, obj.notes, obj.created_by, obj.user_id, obj.voucher_number ?? null, obj.approval_status ?? null, obj.approved_by ?? null, obj.approved_at ?? null, obj.rejection_reason ?? null, obj.cloud_id ?? null, obj.created_at]
      );
    });
    db.cashBoxTransfers.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE cash_box_transfers SET from_cash_box_id = ?, to_cash_box_id = ?, amount = ?, notes = ?, created_by = ?, user_id = ?, voucher_number = ?, approval_status = ?, approved_by = ?, approved_at = ?, rejection_reason = ?, cloud_id = ?, created_at = ? WHERE id = ?;`,
        [merged.from_cash_box_id, merged.to_cash_box_id, merged.amount, merged.notes, merged.created_by, merged.user_id, merged.voucher_number ?? null, merged.approval_status ?? null, merged.approved_by ?? null, merged.approved_at ?? null, merged.rejection_reason ?? null, merged.cloud_id ?? null, merged.created_at, primKey]
      );
    });
    db.cashBoxTransfers.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM cash_box_transfers WHERE id = ?;`, [primKey]);
    });
  }

  // App Users Sync
  if (db.appUsers) {
    db.appUsers.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO app_users (id, name, username, google_email, role, role_template, action_permissions, pin_hash, password_hash, assigned_cash_box_id, can_switch_cash_box, can_transfer_between_boxes, can_settle_cash_box, assigned_sales_ceiling, assigned_remittance_ceiling, offline_stock_only, require_approval_for_vouchers, require_approval_for_transfers, workspace_id, cloud_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.name, obj.username ?? null, obj.google_email ?? null, obj.role, obj.role_template ?? null, obj.action_permissions ? JSON.stringify(obj.action_permissions) : null, obj.pin_hash, obj.password_hash ?? null, obj.assigned_cash_box_id, obj.can_switch_cash_box ? 1 : 0, obj.can_transfer_between_boxes ? 1 : 0, obj.can_settle_cash_box ? 1 : 0, obj.assigned_sales_ceiling ?? null, obj.assigned_remittance_ceiling ?? null, obj.offline_stock_only ? 1 : 0, obj.require_approval_for_vouchers !== false ? 1 : 0, obj.require_approval_for_transfers !== false ? 1 : 0, obj.workspace_id ?? null, obj.cloud_id ?? null, obj.is_active ? 1 : 0, obj.created_at]
      );
    });
    db.appUsers.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE app_users SET name = ?, username = ?, google_email = ?, role = ?, role_template = ?, action_permissions = ?, pin_hash = ?, password_hash = ?, assigned_cash_box_id = ?, can_switch_cash_box = ?, can_transfer_between_boxes = ?, can_settle_cash_box = ?, assigned_sales_ceiling = ?, assigned_remittance_ceiling = ?, offline_stock_only = ?, require_approval_for_vouchers = ?, require_approval_for_transfers = ?, workspace_id = ?, cloud_id = ?, is_active = ?, created_at = ? WHERE id = ?;`,
        [merged.name, merged.username ?? null, merged.google_email ?? null, merged.role, merged.role_template ?? null, merged.action_permissions ? JSON.stringify(merged.action_permissions) : null, merged.pin_hash, merged.password_hash ?? null, merged.assigned_cash_box_id, merged.can_switch_cash_box ? 1 : 0, merged.can_transfer_between_boxes ? 1 : 0, merged.can_settle_cash_box ? 1 : 0, merged.assigned_sales_ceiling ?? null, merged.assigned_remittance_ceiling ?? null, merged.offline_stock_only ? 1 : 0, merged.require_approval_for_vouchers !== false ? 1 : 0, merged.require_approval_for_transfers !== false ? 1 : 0, merged.workspace_id ?? null, merged.cloud_id ?? null, merged.is_active ? 1 : 0, merged.created_at, primKey]
      );
    });
    db.appUsers.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM app_users WHERE id = ?;`, [primKey]);
    });
  }

  // Vouchers Sync
  if (db.vouchers) {
    db.vouchers.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO vouchers (id, voucher_number, voucher_type, target_type, party_name, party_id, party_phone, amount, cash_box_id, target_cash_box_id, payment_method, notes, user_id, user_name, approval_status, approved_by, approved_at, rejection_reason, affects_cash_box_directly, source_table, source_id, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.voucher_number, obj.voucher_type, obj.target_type, obj.party_name, obj.party_id ?? null, obj.party_phone ?? null, obj.amount, obj.cash_box_id, obj.target_cash_box_id ?? null, obj.payment_method ?? null, obj.notes ?? null, obj.user_id ?? null, obj.user_name ?? null, obj.approval_status, obj.approved_by ?? null, obj.approved_at ?? null, obj.rejection_reason ?? null, obj.affects_cash_box_directly ? 1 : 0, obj.source_table ?? null, obj.source_id ?? null, obj.cloud_id ?? null, obj.created_at]
      );
    });
    db.vouchers.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE vouchers SET voucher_number = ?, voucher_type = ?, target_type = ?, party_name = ?, party_id = ?, party_phone = ?, amount = ?, cash_box_id = ?, target_cash_box_id = ?, payment_method = ?, notes = ?, user_id = ?, user_name = ?, approval_status = ?, approved_by = ?, approved_at = ?, rejection_reason = ?, affects_cash_box_directly = ?, source_table = ?, source_id = ?, cloud_id = ?, created_at = ? WHERE id = ?;`,
        [merged.voucher_number, merged.voucher_type, merged.target_type, merged.party_name, merged.party_id ?? null, merged.party_phone ?? null, merged.amount, merged.cash_box_id, merged.target_cash_box_id ?? null, merged.payment_method ?? null, merged.notes ?? null, merged.user_id ?? null, merged.user_name ?? null, merged.approval_status, merged.approved_by ?? null, merged.approved_at ?? null, merged.rejection_reason ?? null, merged.affects_cash_box_directly ? 1 : 0, merged.source_table ?? null, merged.source_id ?? null, merged.cloud_id ?? null, merged.created_at, primKey]
      );
    });
    db.vouchers.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM vouchers WHERE id = ?;`, [primKey]);
    });
  }

  // Stock Transfers Sync
  if (db.stockTransfers) {
    db.stockTransfers.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO stock_transfers (id, transfer_number, product_id, product_name, quantity, from_location, to_location, from_user_id, to_user_id, to_user_name, notes, requested_by, user_id, approval_status, approved_by, approved_at, rejection_reason, cloud_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.transfer_number, obj.product_id, obj.product_name, obj.quantity, obj.from_location, obj.to_location, obj.from_user_id ?? null, obj.to_user_id ?? null, obj.to_user_name ?? null, obj.notes ?? null, obj.requested_by ?? null, obj.user_id ?? null, obj.approval_status, obj.approved_by ?? null, obj.approved_at ?? null, obj.rejection_reason ?? null, obj.cloud_id ?? null, obj.created_at]
      );
    });
    db.stockTransfers.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE stock_transfers SET transfer_number = ?, product_id = ?, product_name = ?, quantity = ?, from_location = ?, to_location = ?, from_user_id = ?, to_user_id = ?, to_user_name = ?, notes = ?, requested_by = ?, user_id = ?, approval_status = ?, approved_by = ?, approved_at = ?, rejection_reason = ?, cloud_id = ?, created_at = ? WHERE id = ?;`,
        [merged.transfer_number, merged.product_id, merged.product_name, merged.quantity, merged.from_location, merged.to_location, merged.from_user_id ?? null, merged.to_user_id ?? null, merged.to_user_name ?? null, merged.notes ?? null, merged.requested_by ?? null, merged.user_id ?? null, merged.approval_status, merged.approved_by ?? null, merged.approved_at ?? null, merged.rejection_reason ?? null, merged.cloud_id ?? null, merged.created_at, primKey]
      );
    });
    db.stockTransfers.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM stock_transfers WHERE id = ?;`, [primKey]);
    });
  }

  // Stock Allocations Sync
  if (db.stockAllocations) {
    db.stockAllocations.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO stock_allocations (id, user_id, user_name, product_id, product_name, allocated_quantity, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.user_id, obj.user_name ?? null, obj.product_id, obj.product_name ?? null, obj.allocated_quantity, obj.updated_at]
      );
    });
    db.stockAllocations.hook('updating', (modifications, primKey, obj) => {
      const merged = { ...obj, ...modifications };
      runSQLiteQueryAsync(
        `UPDATE stock_allocations SET user_id = ?, user_name = ?, product_id = ?, product_name = ?, allocated_quantity = ?, updated_at = ? WHERE id = ?;`,
        [merged.user_id, merged.user_name ?? null, merged.product_id, merged.product_name ?? null, merged.allocated_quantity, merged.updated_at, primKey]
      );
    });
    db.stockAllocations.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM stock_allocations WHERE id = ?;`, [primKey]);
    });
  }

  // Inventory Logs Sync
  if (db.inventoryLogs) {
    db.inventoryLogs.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO inventory_logs (id, product_id, product_name, old_quantity, new_quantity, change_amount, reason, type, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.product_id, obj.product_name ?? null, obj.old_quantity ?? null, obj.new_quantity ?? null, obj.change_amount, obj.reason, obj.type ?? null, obj.notes ?? null, obj.created_at]
      );
    });
    db.inventoryLogs.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM inventory_logs WHERE id = ?;`, [primKey]);
    });
  }

  // Sync Audit Log Sync
  if (db.syncAuditLog) {
    db.syncAuditLog.hook('creating', (primKey, obj) => {
      runSQLiteQueryAsync(
        `INSERT OR REPLACE INTO sync_audit_log (id, entityType, entityId, recordLabel, action, winnerSource, localUpdatedAt, cloudUpdatedAt, summary, previousSnapshot, winningSnapshot, sourceDeviceId, userName, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [primKey || obj.id, obj.entityType, obj.entityId, obj.recordLabel, obj.action, obj.winnerSource, obj.localUpdatedAt ?? null, obj.cloudUpdatedAt ?? null, obj.summary, obj.previousSnapshot ?? null, obj.winningSnapshot ?? null, obj.sourceDeviceId ?? null, obj.userName ?? null, obj.createdAt]
      );
    });
    db.syncAuditLog.hook('deleting', (primKey) => {
      runSQLiteQueryAsync(`DELETE FROM sync_audit_log WHERE id = ?;`, [primKey]);
    });
  }

  // Notes Sync
  db.notes.hook('creating', (primKey, obj) => {
    runSQLiteQueryAsync(
      `INSERT OR REPLACE INTO notes (id, title, content, created_at, reminder_date, is_completed, priority, category, color_tag, calculated_total, checklist, is_pinned, paper_style, font_size, text_align, font_family, line_height, border_style, auto_sum) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [primKey || obj.id, obj.title, obj.content, obj.created_at, obj.reminder_date, obj.is_completed ? 1 : 0, obj.priority, obj.category ?? null, obj.color_tag ?? null, obj.calculated_total ?? null, obj.checklist ? JSON.stringify(obj.checklist) : null, obj.is_pinned ? 1 : 0, obj.paper_style ?? null, obj.font_size ?? null, obj.text_align ?? null, obj.font_family ?? null, obj.line_height ?? null, obj.border_style ?? null, obj.auto_sum ? 1 : 0]
    );
  });
  db.notes.hook('updating', (modifications, primKey, obj) => {
    const merged = { ...obj, ...modifications };
    runSQLiteQueryAsync(
      `UPDATE notes SET title = ?, content = ?, created_at = ?, reminder_date = ?, is_completed = ?, priority = ?, category = ?, color_tag = ?, calculated_total = ?, checklist = ?, is_pinned = ?, paper_style = ?, font_size = ?, text_align = ?, font_family = ?, line_height = ?, border_style = ?, auto_sum = ? WHERE id = ?;`,
      [merged.title, merged.content, merged.created_at, merged.reminder_date, merged.is_completed ? 1 : 0, merged.priority, merged.category ?? null, merged.color_tag ?? null, merged.calculated_total ?? null, merged.checklist ? JSON.stringify(merged.checklist) : null, merged.is_pinned ? 1 : 0, merged.paper_style ?? null, merged.font_size ?? null, merged.text_align ?? null, merged.font_family ?? null, merged.line_height ?? null, merged.border_style ?? null, merged.auto_sum ? 1 : 0, primKey]
    );
  });
  db.notes.hook('deleting', (primKey) => {
    runSQLiteQueryAsync(`DELETE FROM notes WHERE id = ?;`, [primKey]);
  });

  // Settings Sync (db.settings primary key is auto-increment ++id, while SQLite table is keyed by text `key`)
  db.settings.hook('creating', (_primKey, obj) => {
    if (!obj?.key) return;
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);`, [obj.key, JSON.stringify(obj.value)]);
  });
  db.settings.hook('updating', (modifications, _primKey, obj) => {
    const merged = { ...obj, ...modifications };
    if (!merged?.key) return;
    runSQLiteQueryAsync(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);`, [merged.key, JSON.stringify(merged.value)]);
  });
  db.settings.hook('deleting', (_primKey, obj) => {
    if (!obj?.key) return;
    runSQLiteQueryAsync(`DELETE FROM settings WHERE key = ?;`, [obj.key]);
  });

  console.log('✅ Real-time synchronization hooks successfully linked between Dexie and Native SQLite.');
}

// Helpers
async function runSQLiteQuery(statement: string, params: any[]): Promise<void> {
  if (!sqliteDb) return;
  try {
    await sqliteDb.run(statement, params);
  } catch (err) {
    console.error('SQLite query execution error:', statement, err);
  }
}

function runSQLiteQueryAsync(statement: string, params: any[]): void {
  if (!sqliteDb) return;
  sqliteDb.run(statement, params).catch((err: any) => {
    console.error('Async SQLite query execution error:', statement, err);
  });
}

/**
 * Clears all mirrored business tables in Native SQLite on Factory Reset so deleted data cannot resurrect from SQLite cache.
 */
export async function clearSQLiteDatabase(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !sqliteDb) return;
  const tables = [
    'products', 'customers', 'suppliers', 'sales', 'sale_items',
    'debts', 'supplier_payments', 'cash_withdrawals', 'notes',
    'sales_settlements', 'expenses', 'sale_refunds', 'cash_boxes',
    'cash_box_transfers', 'app_users', 'vouchers', 'stock_transfers',
    'stock_allocations', 'inventory_logs', 'sync_audit_log'
  ];
  for (const t of tables) {
    try {
      await sqliteDb.run(`DELETE FROM ${t};`, []);
    } catch (err) {
      console.warn(`Failed to clear SQLite table ${t}:`, err);
    }
  }
}
