import fs from "node:fs";
import path from "node:path";
import SQLite from "better-sqlite3";
import pg from "pg";
import { DEFAULT_FORM_SETTINGS, DEFAULT_WIDGET_SETTINGS } from "./defaults.js";

const { Pool } = pg;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    form_settings TEXT NOT NULL,
    widget_settings TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'free',
    accepting INTEGER NOT NULL DEFAULT 1,
    email_verified INTEGER NOT NULL DEFAULT 1,
    session_version INTEGER NOT NULL DEFAULT 0,
    onboarding_form_completed_at TEXT,
    onboarding_link_shared_at TEXT,
    first_review_approved INTEGER NOT NULL DEFAULT 0,
    widget_live_at TEXT,
    activated_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS auth_tokens_user_purpose
    ON auth_tokens(user_id, purpose, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS testimonials (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    client_role TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    answers TEXT NOT NULL DEFAULT '[]',
    is_approved INTEGER NOT NULL DEFAULT 0,
    public_display_consent INTEGER NOT NULL DEFAULT 0,
    social_media_consent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS testimonials_profile_created
    ON testimonials(profile_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS testimonials_profile_approved
    ON testimonials(profile_id, is_approved)`,
  `CREATE TABLE IF NOT EXISTS testimonial_sources (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(profile_id, name)
  )`,
  `CREATE TABLE IF NOT EXISTS billing_subscriptions (
    razorpay_subscription_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL CHECK (plan IN ('monthly', 'annual')),
    status TEXT NOT NULL,
    current_start INTEGER,
    current_end INTEGER,
    start_at INTEGER,
    pro_until INTEGER,
    cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS billing_subscriptions_user_updated
    ON billing_subscriptions(user_id, updated_at DESC)`,
];

function sqliteDatabase(databasePath) {
  if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });
  }

  const connection = new SQLite(databasePath);
  connection.pragma("foreign_keys = ON");
  connection.pragma("journal_mode = WAL");
  connection.exec(SCHEMA.join(";"));
  const userColumns = connection.prepare("PRAGMA table_info(users)").all();
  if (!userColumns.some((column) => column.name === "email_verified")) {
    connection.exec("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1");
  }
  if (!userColumns.some((column) => column.name === "session_version")) {
    connection.exec("ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0");
  }
  if (!userColumns.some((column) => column.name === "onboarding_form_completed_at")) {
    connection.exec("ALTER TABLE users ADD COLUMN onboarding_form_completed_at TEXT");
  }
  if (!userColumns.some((column) => column.name === "onboarding_link_shared_at")) {
    connection.exec("ALTER TABLE users ADD COLUMN onboarding_link_shared_at TEXT");
  }
  if (!userColumns.some((column) => column.name === "first_review_approved")) {
    connection.exec("ALTER TABLE users ADD COLUMN first_review_approved INTEGER NOT NULL DEFAULT 0");
  }
  if (!userColumns.some((column) => column.name === "widget_live_at")) {
    connection.exec("ALTER TABLE users ADD COLUMN widget_live_at TEXT");
  }
  if (!userColumns.some((column) => column.name === "activated_at")) {
    connection.exec("ALTER TABLE users ADD COLUMN activated_at TEXT");
  }
  connection.exec(`
    UPDATE users SET first_review_approved = 1
    WHERE EXISTS (SELECT 1 FROM testimonials WHERE profile_id = users.id AND is_approved = 1)
  `);
  const columns = connection.prepare("PRAGMA table_info(testimonials)").all();
  if (!columns.some((column) => column.name === "source_id")) {
    connection.exec("ALTER TABLE testimonials ADD COLUMN source_id TEXT");
  }
  if (!columns.some((column) => column.name === "public_display_consent")) {
    connection.exec("ALTER TABLE testimonials ADD COLUMN public_display_consent INTEGER NOT NULL DEFAULT 0");
  }
  if (!columns.some((column) => column.name === "social_media_consent")) {
    connection.exec("ALTER TABLE testimonials ADD COLUMN social_media_consent INTEGER NOT NULL DEFAULT 0");
  }
  connection.exec("CREATE INDEX IF NOT EXISTS testimonials_profile_source ON testimonials(profile_id, source_id)");
  return {
    async get(sql, params = []) {
      return connection.prepare(sql).get(...params);
    },
    async all(sql, params = []) {
      return connection.prepare(sql).all(...params);
    },
    async run(sql, params = []) {
      const result = connection.prepare(sql).run(...params);
      return { rowCount: result.changes, changes: result.changes };
    },
    async close() {
      connection.close();
    },
  };
}

function postgresDatabase(databaseUrl) {
  const pool = new Pool({ connectionString: databaseUrl });
  const placeholders = (sql) => {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  };

  return {
    async initialize() {
      for (const statement of SCHEMA) await pool.query(statement);
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified INTEGER NOT NULL DEFAULT 1");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_form_completed_at TEXT");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_link_shared_at TEXT");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS first_review_approved INTEGER NOT NULL DEFAULT 0");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS widget_live_at TEXT");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS activated_at TEXT");
      await pool.query("ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS source_id TEXT");
      await pool.query("ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS public_display_consent INTEGER NOT NULL DEFAULT 0");
      await pool.query("ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS social_media_consent INTEGER NOT NULL DEFAULT 0");
      await pool.query(`
        UPDATE users SET first_review_approved = 1
        WHERE EXISTS (SELECT 1 FROM testimonials WHERE profile_id = users.id AND is_approved = 1)
      `);
      await pool.query("CREATE INDEX IF NOT EXISTS testimonials_profile_source ON testimonials(profile_id, source_id)");
    },
    async get(sql, params = []) {
      const result = await pool.query(placeholders(sql), params);
      return result.rows[0];
    },
    async all(sql, params = []) {
      const result = await pool.query(placeholders(sql), params);
      return result.rows;
    },
    async run(sql, params = []) {
      const result = await pool.query(placeholders(sql), params);
      return { rowCount: result.rowCount, changes: result.rowCount };
    },
    async close() {
      await pool.end();
    },
  };
}

export async function createDatabase(databaseConfig) {
  if (typeof databaseConfig === "string") return sqliteDatabase(databaseConfig);

  if (databaseConfig.databaseUrl) {
    const database = postgresDatabase(databaseConfig.databaseUrl);
    try {
      await database.initialize();
      return database;
    } catch (error) {
      await database.close();
      throw error;
    }
  }
  return sqliteDatabase(databaseConfig.databasePath);
}

export function isUniqueConstraintError(error) {
  return error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.code === "23505";
}

export async function createUser(db, { id, email, passwordHash, createdAt, emailVerified = false }) {
  await db.run(`
    INSERT INTO users (id, email, password_hash, form_settings, widget_settings, email_verified, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    id,
    email,
    passwordHash,
    JSON.stringify(DEFAULT_FORM_SETTINGS),
    JSON.stringify(DEFAULT_WIDGET_SETTINGS),
    emailVerified ? 1 : 0,
    createdAt,
  ]);
}
