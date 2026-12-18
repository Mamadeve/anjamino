import { table, integer, text, index, sql } from 'sdk/db';

export const users = table('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  telegram_id: integer('telegram_id').unique().notNull(),
  username: text('username'),
  first_name: text('first_name'),
  language: text('language').default('fa'),
  created_at: integer('created_at').default(sql`(unixepoch())`),
});

export const inputs = table('inputs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  owner_telegram_id: integer('owner_telegram_id').notNull(),
  chat_id: integer('chat_id').notNull(),
  kind: text('kind').notNull(),
  text_value: text('text_value'),
  file_id: text('file_id'),
  file_name: text('file_name'),
  file_size: integer('file_size'),
  mime_type: text('mime_type'),
  source_message_id: integer('source_message_id'),
  created_at: integer('created_at').default(sql`(unixepoch())`),
}, (t) => ({
  ownerIdx: index('idx_inputs_owner').on(t.owner_telegram_id, t.created_at),
}));

export const jobs = table('jobs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  owner_telegram_id: integer('owner_telegram_id').notNull(),
  chat_id: integer('chat_id').notNull(),
  input_id: integer('input_id'),
  input2_id: integer('input2_id'),
  tool_id: text('tool_id').notNull(),
  params: text('params'),
  status: text('status').notNull().default('queued'),
  progress: integer('progress').default(0),
  status_message_id: integer('status_message_id'),
  error: text('error'),
  created_at: integer('created_at').default(sql`(unixepoch())`),
  updated_at: integer('updated_at').default(sql`(unixepoch())`),
}, (t) => ({
  ownerIdx: index('idx_jobs_owner').on(t.owner_telegram_id, t.created_at),
  statusIdx: index('idx_jobs_status').on(t.status),
}));

export const favorites = table('favorites', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  owner_telegram_id: integer('owner_telegram_id').notNull(),
  tool_id: text('tool_id').notNull(),
  created_at: integer('created_at').default(sql`(unixepoch())`),
}, (t) => ({
  ownerIdx: index('idx_favorites_owner').on(t.owner_telegram_id),
}));

export const settings = table('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
});

export const uploadChunks = table('upload_chunks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  job_id: integer('job_id').notNull(),
  idx: integer('idx').notNull(),
  data: text('data').notNull(),
  created_at: integer('created_at').default(sql`(unixepoch())`),
}, (t) => ({
  jobIdx: index('idx_upload_chunks_job').on(t.job_id, t.idx),
}));
