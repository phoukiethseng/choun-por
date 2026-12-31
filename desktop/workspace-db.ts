import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { StoredWorkspace } from '../src/shared/desktop-rpc';

let database: Database | null = null;
let databasePath: string | null = null;

export function configureWorkspaceDatabase(path: string): void {
  databasePath = path;
}

interface MetaRow {
  version: number;
  active_id: string;
  saved_at: number;
}

interface DataRow {
  data: string;
}

function openDatabase(): Database {
  if (database) return database;
  const override = databasePath || Bun.env.CHOUNPOR_DB_PATH?.trim();
  if (!override) throw new Error('Workspace database path is not configured.');
  const path = override;
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { create: true });
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS workspace_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL,
      active_id TEXT NOT NULL,
      saved_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workspace_instances (
      position INTEGER PRIMARY KEY,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workspace_brand_kits (
      position INTEGER PRIMARY KEY,
      id TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workspace_signoffs (
      position INTEGER PRIMARY KEY,
      id TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workspace_recipients (
      position INTEGER PRIMARY KEY,
      id TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workspace_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  database = db;
  return db;
}

function readList(db: Database, table: string): unknown[] {
  const rows = db.query(`SELECT data FROM ${table} ORDER BY position`).all() as unknown as DataRow[];
  return rows.map((row) => JSON.parse(row.data) as unknown);
}

function entryId(entry: unknown): string {
  if (entry && typeof entry === 'object' && typeof (entry as { id?: unknown }).id === 'string') {
    return (entry as { id: string }).id;
  }
  return '';
}

export function loadWorkspace(): StoredWorkspace | null {
  const db = openDatabase();
  const meta = db
    .query('SELECT version, active_id, saved_at FROM workspace_meta WHERE id = 1')
    .get() as unknown as MetaRow | null;
  if (!meta) return null;
  return {
    version: meta.version,
    activeId: meta.active_id,
    instances: readList(db, 'workspace_instances'),
    brandKits: readList(db, 'workspace_brand_kits'),
    signoffs: readList(db, 'workspace_signoffs'),
    recipients: readList(db, 'workspace_recipients'),
    savedAt: meta.saved_at,
  };
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (!workspace || typeof workspace !== 'object' || !Array.isArray(workspace.instances)) {
    throw new Error('Invalid workspace payload.');
  }
  const db = openDatabase();
  const version = typeof workspace.version === 'number' ? workspace.version : 0;
  const activeId = typeof workspace.activeId === 'string' ? workspace.activeId : '';
  const savedAt =
    typeof workspace.savedAt === 'number' && Number.isFinite(workspace.savedAt)
      ? workspace.savedAt
      : Date.now();
  const brandKits = Array.isArray(workspace.brandKits) ? workspace.brandKits : [];
  const signoffs = Array.isArray(workspace.signoffs) ? workspace.signoffs : [];
  const recipients = Array.isArray(workspace.recipients) ? workspace.recipients : [];

  const save = db.transaction(() => {
    db.query(
      `INSERT INTO workspace_meta (id, version, active_id, saved_at)
       VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         version = excluded.version,
         active_id = excluded.active_id,
         saved_at = excluded.saved_at`,
    ).run(version, activeId, savedAt);

    db.exec(`
      DELETE FROM workspace_instances;
      DELETE FROM workspace_brand_kits;
      DELETE FROM workspace_signoffs;
      DELETE FROM workspace_recipients;
    `);

    const insertInstance = db.prepare(
      'INSERT INTO workspace_instances (position, id, name, data) VALUES (?, ?, ?, ?)',
    );
    workspace.instances.forEach((entry, index) => {
      const name =
        entry && typeof entry === 'object' && typeof (entry as { name?: unknown }).name === 'string'
          ? (entry as { name: string }).name
          : '';
      insertInstance.run(index, entryId(entry), name, JSON.stringify(entry));
    });

    const insertKit = db.prepare(
      'INSERT INTO workspace_brand_kits (position, id, data) VALUES (?, ?, ?)',
    );
    brandKits.forEach((entry, index) => {
      insertKit.run(index, entryId(entry), JSON.stringify(entry));
    });

    const insertSignoff = db.prepare(
      'INSERT INTO workspace_signoffs (position, id, data) VALUES (?, ?, ?)',
    );
    signoffs.forEach((entry, index) => {
      insertSignoff.run(index, entryId(entry), JSON.stringify(entry));
    });

    const insertRecipient = db.prepare(
      'INSERT INTO workspace_recipients (position, id, data) VALUES (?, ?, ?)',
    );
    recipients.forEach((entry, index) => {
      insertRecipient.run(index, entryId(entry), JSON.stringify(entry));
    });
  });

  save();
}

export function deleteWorkspace(): void {
  const db = openDatabase();
  db.exec(`
    DELETE FROM workspace_instances;
    DELETE FROM workspace_brand_kits;
    DELETE FROM workspace_signoffs;
    DELETE FROM workspace_recipients;
    DELETE FROM workspace_meta;
  `);
}

export function getSetting(key: string): string | null {
  const db = openDatabase();
  const row = db.query('SELECT value FROM workspace_settings WHERE key = ?').get(key) as
    | { value: string }
    | null;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  const db = openDatabase();
  db.query(
    `INSERT INTO workspace_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(key, value);
}
