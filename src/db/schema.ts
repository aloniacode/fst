import { index, int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';

/**
 * 示例表：users
 * 表结构变更后执行 `npm run db:generate` 生成迁移、`npm run db:migrate` 应用迁移
 */
export const users = mysqlTable(
  'users',
  {
    id: int('id').autoincrement().primaryKey(),
    name: varchar('name', { length: 64 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index('idx_users_email').on(table.email)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
