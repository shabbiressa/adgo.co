-- ADGO Digital - Hostinger MySQL 8.0 / MariaDB Production Schema
-- Engine: InnoDB | Charset: utf8mb4_unicode_ci

CREATE TABLE IF NOT EXISTS users (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clients (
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
  INDEX idx_clients_user_id (user_id),
  INDEX idx_clients_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS packages (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriptions (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contracts (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS invoices (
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
  INDEX idx_invoices_client (client_id),
  INDEX idx_invoices_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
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
  INDEX idx_payments_client (client_id),
  INDEX idx_payments_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_services (
  id VARCHAR(64) PRIMARY KEY,
  project_id VARCHAR(64) NOT NULL,
  client_id VARCHAR(64) NOT NULL,
  service_name VARCHAR(120) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'not_started',
  progress_percent INT NOT NULL DEFAULT 0,
  assigned_to VARCHAR(64),
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_proj_services_project (project_id),
  INDEX idx_proj_services_client (client_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tasks (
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
  INDEX idx_tasks_client (client_id),
  INDEX idx_tasks_project (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reports (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS credentials (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS approvals (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversations (
  id VARCHAR(64) PRIMARY KEY,
  client_id VARCHAR(64) NOT NULL UNIQUE,
  subject VARCHAR(255) NOT NULL,
  last_message_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_tickets (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS leads (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_pages (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS portfolio_projects (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_members (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  role_title VARCHAR(160) NOT NULL,
  department VARCHAR(120) NOT NULL,
  bio TEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS testimonials (
  id VARCHAR(64) PRIMARY KEY,
  author_name VARCHAR(160) NOT NULL,
  author_role VARCHAR(160) NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  quote TEXT NOT NULL,
  outcome TEXT NOT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faqs (
  id VARCHAR(64) PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category VARCHAR(80) NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seo_metadata (
  id VARCHAR(64) PRIMARY KEY,
  route_path VARCHAR(255) NOT NULL UNIQUE,
  meta_title VARCHAR(255) NOT NULL,
  meta_description TEXT NOT NULL,
  focus_keyword VARCHAR(120),
  canonical_url VARCHAR(255) NOT NULL,
  robots VARCHAR(64) NOT NULL DEFAULT 'index,follow',
  schema_type VARCHAR(64) NOT NULL DEFAULT 'WebPage',
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS redirects (
  id VARCHAR(64) PRIMARY KEY,
  source_path VARCHAR(255) NOT NULL UNIQUE,
  target_path VARCHAR(255) NOT NULL,
  status_code INT NOT NULL DEFAULT 301,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_library (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  file_type VARCHAR(64) NOT NULL,
  url TEXT NOT NULL,
  alt_text VARCHAR(255) NOT NULL,
  uploaded_by VARCHAR(64) NOT NULL,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cms_settings (
  setting_key VARCHAR(120) PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  subscribed_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_chat_sessions (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_chat_messages (
  id VARCHAR(64) PRIMARY KEY,
  session_id VARCHAR(64) NOT NULL,
  sender_type VARCHAR(24) NOT NULL,
  sender_name VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_live_chat_msg_sess (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
