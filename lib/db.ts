import fs from 'node:fs';
import path from 'node:path';
import type {Pool, PoolConnection, RowDataPacket, ResultSetHeader} from 'mysql2/promise';
import {generateId} from './crypto';
import {
  SEED_BLOG_POSTS,
  SEED_CORE_SEO,
  SEED_FAQS,
  SEED_PACKAGES,
  SEED_PORTFOLIO,
  SEED_SERVICES,
  SEED_TEAM,
} from './seed-data';

interface SqliteStmt {
  all(...params: unknown[]): unknown[];
  get(...params: unknown[]): unknown;
  run(...params: unknown[]): {changes: number | bigint};
}

interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}

export function isMySqlMode(): boolean {
  return Boolean(
    process.env.MYSQL_HOST &&
      process.env.MYSQL_USER &&
      process.env.MYSQL_DATABASE
  );
}

export function getDatabaseEngine(): 'mysql' | 'sqlite' {
  return isMySqlMode() ? 'mysql' : 'sqlite';
}

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  exec(sql: string, params?: unknown[]): Promise<{changes: number}>;
}

declare global {
  var __adgoMysqlPool: Pool | undefined;
  var __adgoSqliteDb: SqliteDb | undefined;
  var __adgoDbInitPromise: Promise<void> | undefined;
}

function sanitizeParams(params: unknown[] = []): unknown[] {
  return params.map((p) => (p === undefined ? null : p));
}

async function getMysqlPool(): Promise<Pool> {
  if (!globalThis.__adgoMysqlPool) {
    const mysql = await import('mysql2/promise');
    globalThis.__adgoMysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE,
      ssl: process.env.MYSQL_SSL === 'true' ? {rejectUnauthorized: false} : undefined,
      waitForConnections: true,
      connectionLimit: 10,
      charset: 'utf8mb4',
    });
  }
  return globalThis.__adgoMysqlPool;
}

async function getSqliteDb(): Promise<SqliteDb> {
  if (!globalThis.__adgoSqliteDb) {
    const g = globalThis as typeof globalThis & {__adgoSqliteWarnFiltered?: boolean};
    if (!g.__adgoSqliteWarnFiltered) {
      g.__adgoSqliteWarnFiltered = true;
      const origEmitWarning = process.emitWarning.bind(process);
      process.emitWarning = ((warning: string | Error, ...args: unknown[]) => {
        const msg = typeof warning === 'string' ? warning : warning?.message || '';
        const name = typeof warning === 'object' && warning ? warning.name : String(args[0] || '');
        if (name === 'ExperimentalWarning' && msg.includes('SQLite')) {
          return;
        }
        return (origEmitWarning as (...a: unknown[]) => void)(warning, ...args);
      }) as typeof process.emitWarning;

      const origEmit = process.emit.bind(process);
      process.emit = ((event: string | symbol, ...args: unknown[]) => {
        if (event === 'warning') {
          const w = args[0] as {name?: string; message?: string} | string | undefined;
          const name = typeof w === 'object' && w ? w.name || '' : '';
          const msg = typeof w === 'string' ? w : w?.message || '';
          if (name === 'ExperimentalWarning' && msg.includes('SQLite')) {
            return false;
          }
        }
        return (origEmit as (...a: unknown[]) => boolean)(event, ...args);
      }) as typeof process.emit;
    }

    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, {recursive: true});
    }
    const sqliteModule = 'node:' + 'sqlite';
    const {DatabaseSync} = (await import(/* webpackIgnore: true */ sqliteModule)) as {
      DatabaseSync: new (path: string) => SqliteDb;
    };
    const dbPath = path.join(dataDir, 'adgo.db');
    const instance = new DatabaseSync(dbPath);
    instance.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    globalThis.__adgoSqliteDb = instance;
  }
  return globalThis.__adgoSqliteDb;
}

const MYSQL_DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(64) NOT NULL DEFAULT 'client',
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    email_verified TINYINT(1) NOT NULL DEFAULT 0,
    verification_token VARCHAR(128),
    reset_token VARCHAR(128),
    reset_expires BIGINT,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS clients (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    whatsapp VARCHAR(64) NOT NULL,
    alt_phone VARCHAR(64),
    country VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    business_name VARCHAR(255) NOT NULL,
    business_category VARCHAR(120) NOT NULL,
    business_website VARCHAR(255),
    business_address TEXT,
    business_email VARCHAR(255),
    business_phone VARCHAR(64),
    business_description TEXT,
    target_audience TEXT,
    target_location VARCHAR(255),
    business_logo_url TEXT,
    social_links_json TEXT,
    assigned_pm_id VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_clients_user_id (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS packages (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(128) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    tagline VARCHAR(255) NOT NULL,
    monthly_price DECIMAL(12,2) NOT NULL,
    currency VARCHAR(16) NOT NULL DEFAULT 'PKR',
    billing_frequency VARCHAR(32) NOT NULL DEFAULT 'monthly',
    deposit_percent INT NOT NULL DEFAULT 50,
    second_payment_days INT NOT NULL DEFAULT 14,
    duration_months INT NOT NULL DEFAULT 3,
    social_posts_count INT NOT NULL DEFAULT 0,
    ad_management TINYINT(1) NOT NULL DEFAULT 0,
    seo_included TINYINT(1) NOT NULL DEFAULT 0,
    gmb_included TINYINT(1) NOT NULL DEFAULT 0,
    website_included TINYINT(1) NOT NULL DEFAULT 0,
    included_ad_spend VARCHAR(120),
    services_json TEXT NOT NULL,
    deliverables_json TEXT NOT NULL,
    terms_summary TEXT NOT NULL,
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    package_id VARCHAR(64) NOT NULL,
    package_name VARCHAR(255) NOT NULL,
    monthly_price DECIMAL(12,2) NOT NULL,
    currency VARCHAR(16) NOT NULL DEFAULT 'PKR',
    deposit_percent INT NOT NULL DEFAULT 50,
    second_payment_days INT NOT NULL DEFAULT 14,
    start_date VARCHAR(40) NOT NULL,
    next_renewal_date VARCHAR(40) NOT NULL,
    duration_months INT NOT NULL DEFAULT 3,
    special_requirements TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'pending_payment',
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_subscriptions_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS contracts (
    id VARCHAR(64) PRIMARY KEY,
    contract_number VARCHAR(64) NOT NULL UNIQUE,
    version INT NOT NULL DEFAULT 1,
    client_id VARCHAR(64) NOT NULL,
    subscription_id VARCHAR(64) NOT NULL,
    package_name VARCHAR(255) NOT NULL,
    monthly_price DECIMAL(12,2) NOT NULL,
    currency VARCHAR(16) NOT NULL DEFAULT 'PKR',
    payment_terms TEXT NOT NULL,
    deliverables_json TEXT NOT NULL,
    start_date VARCHAR(40) NOT NULL,
    body_text LONGTEXT NOT NULL,
    signer_name VARCHAR(255) NOT NULL,
    signature_data_url LONGTEXT NOT NULL,
    accepted_terms TINYINT(1) NOT NULL DEFAULT 1,
    signed_at VARCHAR(40) NOT NULL,
    signer_ip VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'signed',
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_contracts_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id VARCHAR(64) PRIMARY KEY,
    invoice_number VARCHAR(64) NOT NULL UNIQUE,
    client_id VARCHAR(64) NOT NULL,
    subscription_id VARCHAR(64) NOT NULL,
    package_name VARCHAR(255) NOT NULL,
    billing_period VARCHAR(120) NOT NULL,
    installment_label VARCHAR(120) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency VARCHAR(16) NOT NULL DEFAULT 'PKR',
    due_date VARCHAR(40) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'upcoming',
    notes TEXT,
    idempotency_key VARCHAR(128) UNIQUE,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_invoices_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(64) PRIMARY KEY,
    invoice_id VARCHAR(64) NOT NULL,
    client_id VARCHAR(64) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(16) NOT NULL DEFAULT 'PKR',
    method VARCHAR(64) NOT NULL,
    transaction_ref VARCHAR(128) NOT NULL,
    proof_data_url LONGTEXT,
    proof_filename VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'pending_verification',
    verified_by VARCHAR(64),
    verified_at VARCHAR(40),
    rejection_reason TEXT,
    receipt_number VARCHAR(64),
    submitted_at VARCHAR(40) NOT NULL,
    INDEX idx_payments_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    subscription_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'in_progress',
    progress_percent INT NOT NULL DEFAULT 0,
    start_date VARCHAR(40) NOT NULL,
    target_date VARCHAR(40),
    manager_id VARCHAR(64),
    notes TEXT,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_projects_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS project_services (
    id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL,
    client_id VARCHAR(64) NOT NULL,
    service_name VARCHAR(120) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'not_started',
    progress_percent INT NOT NULL DEFAULT 0,
    assigned_to VARCHAR(64),
    updated_at VARCHAR(40) NOT NULL,
    INDEX idx_proj_services_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL,
    client_id VARCHAR(64) NOT NULL,
    service_category VARCHAR(120) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority VARCHAR(32) NOT NULL DEFAULT 'medium',
    status VARCHAR(32) NOT NULL DEFAULT 'todo',
    assigned_to VARCHAR(64),
    due_date VARCHAR(40),
    completed_at VARCHAR(40),
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_tasks_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS reports (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    project_id VARCHAR(64),
    report_type VARCHAR(24) NOT NULL,
    report_date VARCHAR(40) NOT NULL,
    service_category VARCHAR(120) NOT NULL,
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    metrics_json TEXT NOT NULL,
    work_completed TEXT NOT NULL,
    client_notes TEXT,
    internal_notes TEXT,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    author_id VARCHAR(64) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_reports_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS credentials (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    label VARCHAR(160) NOT NULL,
    category VARCHAR(64) NOT NULL,
    login_url VARCHAR(255),
    username VARCHAR(255),
    provider VARCHAR(120),
    renewal_date VARCHAR(40),
    encrypted_secret LONGTEXT NOT NULL,
    iv VARCHAR(64) NOT NULL,
    auth_tag VARCHAR(64) NOT NULL,
    notes TEXT,
    updated_by VARCHAR(64) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    INDEX idx_credentials_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    doc_type VARCHAR(48) NOT NULL,
    reference_id VARCHAR(64),
    file_url TEXT,
    file_name VARCHAR(255) NOT NULL,
    uploaded_by VARCHAR(64) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_documents_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS approvals (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL,
    project_id VARCHAR(64),
    category VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    asset_url TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    client_feedback TEXT,
    history_json TEXT NOT NULL,
    created_by VARCHAR(64) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    INDEX idx_approvals_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id VARCHAR(64) PRIMARY KEY,
    client_id VARCHAR(64) NOT NULL UNIQUE,
    subject VARCHAR(255) NOT NULL,
    last_message_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(64) PRIMARY KEY,
    conversation_id VARCHAR(64) NOT NULL,
    sender_id VARCHAR(64) NOT NULL,
    sender_role VARCHAR(48) NOT NULL,
    sender_name VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    attachment_url LONGTEXT,
    attachment_name VARCHAR(255),
    read_by_client TINYINT(1) NOT NULL DEFAULT 0,
    read_by_admin TINYINT(1) NOT NULL DEFAULT 0,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_messages_conv (conversation_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS support_tickets (
    id VARCHAR(64) PRIMARY KEY,
    ticket_number VARCHAR(64) NOT NULL UNIQUE,
    client_id VARCHAR(64) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(64) NOT NULL,
    priority VARCHAR(32) NOT NULL DEFAULT 'normal',
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    assigned_agent_id VARCHAR(64),
    source VARCHAR(32) NOT NULL DEFAULT 'portal',
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    INDEX idx_tickets_client (client_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    client_id VARCHAR(64),
    type VARCHAR(48) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    link_url VARCHAR(255),
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    idempotency_key VARCHAR(128) UNIQUE,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_notifications_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS leads (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(64),
    whatsapp VARCHAR(64),
    company VARCHAR(255),
    service_interest VARCHAR(160),
    budget VARCHAR(100),
    source VARCHAR(48) NOT NULL DEFAULT 'contact_form',
    message TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    assigned_to VARCHAR(64),
    follow_up_date VARCHAR(40),
    notes TEXT,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS service_pages (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    parent_slug VARCHAR(120),
    title VARCHAR(255) NOT NULL,
    short_description TEXT NOT NULL,
    overview LONGTEXT NOT NULL,
    problems_json TEXT NOT NULL,
    benefits_json TEXT NOT NULL,
    features_json TEXT NOT NULL,
    process_json TEXT NOT NULL,
    deliverables_json TEXT NOT NULL,
    faqs_json TEXT NOT NULL,
    meta_title VARCHAR(255) NOT NULL,
    meta_description TEXT NOT NULL,
    canonical_url VARCHAR(255) NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS blog_posts (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(200) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    excerpt TEXT NOT NULL,
    content LONGTEXT NOT NULL,
    category VARCHAR(120) NOT NULL,
    tags_json TEXT NOT NULL,
    author_name VARCHAR(120) NOT NULL,
    author_role VARCHAR(120) NOT NULL,
    reading_time VARCHAR(32) NOT NULL,
    meta_title VARCHAR(255) NOT NULL,
    meta_description TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'published',
    published_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS portfolio_projects (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(120) NOT NULL,
    client_industry VARCHAR(120) NOT NULL,
    summary TEXT NOT NULL,
    challenge TEXT NOT NULL,
    solution TEXT NOT NULL,
    before_after_json TEXT NOT NULL,
    technologies_json TEXT NOT NULL,
    is_featured TINYINT(1) NOT NULL DEFAULT 1,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS team_members (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    role_title VARCHAR(160) NOT NULL,
    department VARCHAR(120) NOT NULL,
    bio TEXT NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS testimonials (
    id VARCHAR(64) PRIMARY KEY,
    author_name VARCHAR(160) NOT NULL,
    author_role VARCHAR(160) NOT NULL,
    company_name VARCHAR(160) NOT NULL,
    quote TEXT NOT NULL,
    outcome TEXT NOT NULL,
    is_verified TINYINT(1) NOT NULL DEFAULT 0,
    is_published TINYINT(1) NOT NULL DEFAULT 0,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS faqs (
    id VARCHAR(64) PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category VARCHAR(80) NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS seo_metadata (
    id VARCHAR(64) PRIMARY KEY,
    route_path VARCHAR(255) NOT NULL UNIQUE,
    meta_title VARCHAR(255) NOT NULL,
    meta_description TEXT NOT NULL,
    focus_keyword VARCHAR(120),
    canonical_url VARCHAR(255) NOT NULL,
    robots VARCHAR(64) NOT NULL DEFAULT 'index,follow',
    schema_type VARCHAR(64) NOT NULL DEFAULT 'WebPage',
    updated_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS redirects (
    id VARCHAR(64) PRIMARY KEY,
    source_path VARCHAR(255) NOT NULL UNIQUE,
    target_path VARCHAR(255) NOT NULL,
    status_code INT NOT NULL DEFAULT 301,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS media_library (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    file_type VARCHAR(64) NOT NULL,
    url TEXT NOT NULL,
    alt_text VARCHAR(255) NOT NULL,
    uploaded_by VARCHAR(64) NOT NULL,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS cms_settings (
    setting_key VARCHAR(120) PRIMARY KEY,
    setting_value LONGTEXT NOT NULL,
    updated_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    subscribed_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    actor_id VARCHAR(64) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    action VARCHAR(120) NOT NULL,
    target_type VARCHAR(64) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    details_json TEXT,
    ip_address VARCHAR(64),
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_audit_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS live_chat_sessions (
    id VARCHAR(64) PRIMARY KEY,
    visitor_token_hash VARCHAR(128) NOT NULL,
    visitor_name VARCHAR(160),
    visitor_email VARCHAR(255),
    visitor_whatsapp VARCHAR(64),
    page_url VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'ai',
    assigned_agent_id VARCHAR(64),
    assigned_agent_name VARCHAR(160),
    escalation_reason TEXT,
    email_alert_sent TINYINT(1) NOT NULL DEFAULT 0,
    email_alert_status VARCHAR(160),
    unread_by_admin INT NOT NULL DEFAULT 0,
    last_message_at VARCHAR(40) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    INDEX idx_live_chat_status (status),
    INDEX idx_live_chat_last_msg (last_message_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS live_chat_messages (
    id VARCHAR(64) PRIMARY KEY,
    session_id VARCHAR(64) NOT NULL,
    sender_type VARCHAR(24) NOT NULL,
    sender_name VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    INDEX idx_live_chat_msg_sess (session_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

function toSqliteDdl(mysqlDdl: string): string {
  return mysqlDdl
    .replace(/ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci/g, '')
    .replace(/,\s*INDEX\s+[a-zA-Z0-9_]+\s*\([^)]+\)/g, '')
    .replace(/\bLONGTEXT\b/g, 'TEXT')
    .replace(/\bDECIMAL\(\d+,\d+\)/g, 'REAL')
    .replace(/\bTINYINT\(1\)/g, 'INTEGER')
    .replace(/\bBIGINT\b/g, 'INTEGER')
    .replace(/\bINT\b/g, 'INTEGER')
    .replace(/\bVARCHAR\(\d+\)/g, 'TEXT');
}

function toPlainRow<T>(row: unknown): T {
  if (!row || typeof row !== 'object') return row as T;
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(row as Record<string, unknown>)) {
    if (val instanceof Date) {
      out[key] = val.toISOString();
    } else if (typeof val === 'bigint') {
      out[key] = Number(val);
    } else {
      out[key] = val;
    }
  }
  return out as T;
}

function makeMysqlClient(conn: Pool | PoolConnection): DbClient {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const [rows] = await conn.query<RowDataPacket[]>(sql, sanitizeParams(params));
      return rows.map((r) => toPlainRow<T>(r));
    },
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const [rows] = await conn.query<RowDataPacket[]>(sql, sanitizeParams(params));
      return rows[0] ? toPlainRow<T>(rows[0]) : null;
    },
    async exec(sql: string, params: unknown[] = []): Promise<{changes: number}> {
      const [res] = await conn.query<ResultSetHeader>(sql, sanitizeParams(params));
      return {changes: res.affectedRows ?? 0};
    },
  };
}

function makeSqliteClient(db: SqliteDb): DbClient {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...(sanitizeParams(params) as never[]));
      return rows.map((r) => toPlainRow<T>(r));
    },
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = db.prepare(sql);
      const row = stmt.get(...(sanitizeParams(params) as never[]));
      return row ? toPlainRow<T>(row) : null;
    },
    async exec(sql: string, params: unknown[] = []): Promise<{changes: number}> {
      const stmt = db.prepare(sql);
      const res = stmt.run(...(sanitizeParams(params) as never[]));
      return {changes: Number(res.changes ?? 0)};
    },
  };
}

async function seedInitialData(client: DbClient): Promise<void> {
  const existingSetting = await client.get<{setting_key: string}>(
    'SELECT setting_key FROM cms_settings WHERE setting_key = ?',
    ['site_config']
  );
  if (existingSetting) return;

  const now = new Date().toISOString();
  const insertIgnorePrefix = isMySqlMode() ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';

  const defaultSiteConfig = {
    brandName: 'ADGO Digital',
    tagline: 'Full-Service Digital Marketing & Technology Agency',
    email: 'support@adgodigital.co',
    phone: '+92 333 6660781',
    whatsappNumber: '923336660781',
    address: 'Trade Center, Gulberg Greens Block B, Islamabad, Pakistan',
    markets: ['Pakistan', 'United States', 'United Kingdom', 'Europe', 'International'],
    heroHeadline: 'Digital Growth Systems Engineered for Measurable Revenue',
    heroSubheading:
      'ADGO Digital unites technical SEO, performance advertising, custom web development, and AI voice automation inside one transparent client platform.',
    primaryCtaText: 'Get Started',
    secondaryCtaText: 'Explore Services',
    aboutIntro:
      'Headquartered in Islamabad and serving businesses across Pakistan, the United Kingdom, the United States, and Europe, ADGO Digital combines disciplined creative production with measurable full-stack engineering.',
    aboutMission:
      'Replace fragmented agency retainers and guesswork reporting with unified execution, automated transparency, and verifiable business growth.',
    aboutVision:
      'To be the most trusted digital growth partner for ambitious service businesses, e-commerce brands, and multi-market enterprises.',
    showVerifiedMetrics: false,
    verifiedMetrics: [],
    paymentMethods: {
      bankTransfer: {
        enabled: true,
        bankName: 'Meezan Bank / Corporate IBAN (Configure in Admin)',
        accountTitle: 'ADGO Digital (Pvt) Ltd',
        accountNumber: 'Awaiting Admin IBAN configuration',
      },
      jazzCash: {
        enabled: true,
        accountTitle: 'ADGO Digital',
        number: '+92 333 6660781',
      },
      easypaisa: {
        enabled: true,
        accountTitle: 'ADGO Digital',
        number: '+92 333 6660781',
      },
      onlineGateway: {
        enabled: false,
        provider: 'Stripe / PayFast',
        status: 'Awaiting gateway credentials in Admin > Integrations',
      },
    },
    automationRules: {
      autoCreateProject: true,
      autoGenerateContract: true,
      autoGenerateInitialInvoices: true,
      autoNotifyAdminOnSignup: true,
      autoPaymentReminders: true,
      autoMonthlyRenewalInvoices: true,
      reminderLeadDays: 3,
    },
    integrations: {
      googleAnalyticsId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '',
      gscVerificationTag: process.env.NEXT_PUBLIC_GSC_VERIFICATION || '',
      whatsappBusinessApiConfigured: Boolean(process.env.WHATSAPP_API_TOKEN),
      emailSmtpConfigured: Boolean(process.env.SMTP_URL || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)),
      googleSignInClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
      liveAgentOnline: true,
      liveAgentNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL || process.env.GMAIL_USER || 'support@adgodigital.co',
    },
    contractTemplate: {
      companyLegalName: 'ADGO Digital',
      companyAddress: 'Trade Center, Gulberg Greens Block B, Islamabad, Pakistan',
      companyEmail: 'support@adgodigital.co',
      cancellationPolicy:
        'Either party may cancel recurring monthly services with 14 days written notice prior to the next billing cycle. Advance milestone deposits for work initiated are non-refundable.',
      revisionPolicy:
        'Each deliverable batch includes up to two structured revision rounds submitted via the Client Portal Approval Center within 5 business days.',
      confidentialityClause:
        'Both parties agree to keep proprietary business strategies, credentials, ad account analytics, and financial records strictly confidential.',
    },
    privacyPolicyContent:
      'ADGO Digital collects only the personal, business, and billing information required to deliver contracted marketing and technology services. Client vault credentials are encrypted at rest using AES-256-GCM and access is strictly logged. We never sell or rent client data to third parties.',
    termsContent:
      'Services are governed by the selected package deliverables, milestone payment schedule (default 50% advance upon onboarding and 50% due within 14 days unless otherwise configured), and signed electronic Service Agreement.',
    robotsTxt: `User-agent: *\nDisallow: /admin\nDisallow: /client\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\nSitemap: https://www.adgodigital.co/sitemap.xml`,
  };

  await client.exec(
    `${insertIgnorePrefix} cms_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)`,
    ['site_config', JSON.stringify(defaultSiteConfig), now]
  );

  for (const pkg of SEED_PACKAGES) {
    await client.exec(
      `${insertIgnorePrefix} packages (
        id, slug, name, tagline, monthly_price, currency, billing_frequency,
        deposit_percent, second_payment_days, duration_months, social_posts_count,
        ad_management, seo_included, gmb_included, website_included, included_ad_spend,
        services_json, deliverables_json, terms_summary, is_featured, is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pkg.id,
        pkg.slug,
        pkg.name,
        pkg.tagline,
        pkg.monthly_price,
        pkg.currency,
        pkg.billing_frequency,
        pkg.deposit_percent,
        pkg.second_payment_days,
        pkg.duration_months,
        pkg.social_posts_count,
        pkg.ad_management,
        pkg.seo_included,
        pkg.gmb_included,
        pkg.website_included,
        pkg.included_ad_spend,
        JSON.stringify(pkg.services),
        JSON.stringify(pkg.deliverables),
        pkg.terms_summary,
        pkg.is_featured,
        pkg.is_published,
        pkg.sort_order,
      ]
    );
  }

  for (let i = 0; i < SEED_SERVICES.length; i++) {
    const s = SEED_SERVICES[i];
    await client.exec(
      `${insertIgnorePrefix} service_pages (
        id, slug, parent_slug, title, short_description, overview,
        problems_json, benefits_json, features_json, process_json, deliverables_json,
        faqs_json, meta_title, meta_description, canonical_url, is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        `srv_${i + 1}`,
        s.slug,
        s.parent_slug,
        s.title,
        s.short_description,
        s.overview,
        JSON.stringify(s.problems),
        JSON.stringify(s.benefits),
        JSON.stringify(s.features),
        JSON.stringify(s.process),
        JSON.stringify(s.deliverables),
        JSON.stringify(s.faqs),
        s.meta_title,
        s.meta_description,
        `https://www.adgodigital.co/services/${s.slug}`,
        i + 1,
      ]
    );
  }

  for (let i = 0; i < SEED_BLOG_POSTS.length; i++) {
    const post = SEED_BLOG_POSTS[i];
    const body = `${post.excerpt}\n\n## Strategic Context\n\nBusinesses across Pakistan, the United States, the United Kingdom, and Europe face rising acquisition costs when channels operate in isolation. At ADGO Digital, we align technical architecture, messaging clarity, and measurable conversion paths so every visit can be attributed and improved.\n\n## Execution Checklist\n\n1. Audit existing conversion friction, page load performance, and search indexation.\n2. Align creative hooks and landing page copy directly with buyer intent.\n3. Track every inquiry through structured CRM and weekly attribution reporting.\n\nReady to implement this in your business? Explore our service packages or request an audit from our Islamabad strategy team.`;
    await client.exec(
      `${insertIgnorePrefix} blog_posts (
        id, slug, title, excerpt, content, category, tags_json,
        author_name, author_role, reading_time, meta_title, meta_description, status, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
      [
        `blog_${i + 1}`,
        post.slug,
        post.title,
        post.excerpt,
        body,
        post.category,
        JSON.stringify([post.category, 'Growth Strategy', 'ADGO Digital']),
        'ADGO Editorial Team',
        'Digital Strategy Group',
        post.reading_time,
        `${post.title} | Adgo Digital`,
        post.excerpt,
        post.published_at,
      ]
    );
  }

  for (const p of SEED_PORTFOLIO) {
    await client.exec(
      `${insertIgnorePrefix} portfolio_projects (
        id, slug, title, category, client_industry, summary, challenge, solution,
        before_after_json, technologies_json, is_featured, is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        p.id,
        p.slug,
        p.title,
        p.category,
        p.client_industry,
        p.summary,
        p.challenge,
        p.solution,
        JSON.stringify(p.before_after),
        JSON.stringify(p.technologies),
        p.is_featured,
        p.sort_order,
      ]
    );
  }

  for (const m of SEED_TEAM) {
    await client.exec(
      `${insertIgnorePrefix} team_members (id, name, role_title, department, bio, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [m.id, m.name, m.role_title, m.department, m.bio, m.sort_order]
    );
  }

  for (const f of SEED_FAQS) {
    await client.exec(
      `${insertIgnorePrefix} faqs (id, question, answer, category, is_published, sort_order)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [f.id, f.question, f.answer, f.category, f.sort_order]
    );
  }

  for (const seo of SEED_CORE_SEO) {
    await client.exec(
      `${insertIgnorePrefix} seo_metadata (
        id, route_path, meta_title, meta_description, focus_keyword, canonical_url, robots, schema_type, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'index,follow', ?, ?)`,
      [
        generateId('seo'),
        seo.route_path,
        seo.meta_title,
        seo.meta_description,
        seo.focus_keyword,
        `https://www.adgodigital.co${seo.route_path === '/' ? '' : seo.route_path}`,
        seo.schema_type,
        now,
      ]
    );
  }
}

async function ensureDefaultAdminAccount(client: DbClient): Promise<void> {
  const existing = await client.get<{id: string}>('SELECT id FROM users WHERE email = ?', ['admin']);
  if (existing) return;
  const now = new Date().toISOString();
  const insertIgnorePrefix = isMySqlMode() ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
  const defaultHash =
    '903cb9e2fb48c43ac23fc7ccbb35a3a3:0da6754dad6f5678e2c5fd5ef237a23e2c52da21301748ecf9249344595416cdbb057de75117f80acb1627d20cbac37b741da366861009cea327487790c37174';
  await client.exec(
    `${insertIgnorePrefix} users (id, email, password_hash, full_name, role, status, email_verified, created_at, updated_at)
     VALUES (?, 'admin', ?, 'Super Admin', 'super_admin', 'active', 1, ?, ?)`,
    ['adm_root_01', defaultHash, now, now]
  );
}

export async function ensureInitialized(): Promise<void> {
  if (!globalThis.__adgoDbInitPromise) {
    globalThis.__adgoDbInitPromise = (async () => {
      if (isMySqlMode()) {
        const pool = await getMysqlPool();
        const client = makeMysqlClient(pool);
        for (const stmt of MYSQL_DDL_STATEMENTS) {
          await client.exec(stmt);
        }
        await seedInitialData(client);
        await ensureDefaultAdminAccount(client);
      } else {
        const db = await getSqliteDb();
        for (const stmt of MYSQL_DDL_STATEMENTS) {
          db.exec(toSqliteDdl(stmt));
        }
        const sqliteClient = makeSqliteClient(db);
        await seedInitialData(sqliteClient);
        await ensureDefaultAdminAccount(sqliteClient);
      }
    })();
  }
  await globalThis.__adgoDbInitPromise;
}

export async function dbQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureInitialized();
  if (isMySqlMode()) {
    const pool = await getMysqlPool();
    return makeMysqlClient(pool).query<T>(sql, params);
  }
  const db = await getSqliteDb();
  return makeSqliteClient(db).query<T>(sql, params);
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  await ensureInitialized();
  if (isMySqlMode()) {
    const pool = await getMysqlPool();
    return makeMysqlClient(pool).get<T>(sql, params);
  }
  const db = await getSqliteDb();
  return makeSqliteClient(db).get<T>(sql, params);
}

export async function dbExec(
  sql: string,
  params: unknown[] = []
): Promise<{changes: number}> {
  await ensureInitialized();
  if (isMySqlMode()) {
    const pool = await getMysqlPool();
    return makeMysqlClient(pool).exec(sql, params);
  }
  const db = await getSqliteDb();
  return makeSqliteClient(db).exec(sql, params);
}

export async function dbInsertIgnore(
  tableAndColumnsSql: string,
  params: unknown[] = []
): Promise<{changes: number}> {
  const prefix = isMySqlMode() ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
  return dbExec(`${prefix} ${tableAndColumnsSql}`, params);
}

export async function dbTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  await ensureInitialized();
  if (isMySqlMode()) {
    const pool = await getMysqlPool();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(makeMysqlClient(conn));
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } else {
    const db = await getSqliteDb();
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = await fn(makeSqliteClient(db));
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}
