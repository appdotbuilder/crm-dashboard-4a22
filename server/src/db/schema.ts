import { serial, text, pgTable, timestamp, pgEnum, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enum definitions
export const leadSourceEnum = pgEnum('lead_source', ['website', 'referral', 'social_media', 'cold_call', 'advertisement']);
export const leadStatusEnum = pgEnum('lead_status', ['new', 'contacted', 'qualified']);
export const taskStatusEnum = pgEnum('task_status', ['pending', 'in_progress', 'completed']);

// Customers table
export const customersTable = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  address: text('address'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Leads table
export const leadsTable = pgTable('leads', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  source: leadSourceEnum('source').notNull(),
  status: leadStatusEnum('status').default('new').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Tasks table
export const tasksTable = pgTable('tasks', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  due_date: timestamp('due_date'),
  status: taskStatusEnum('status').default('pending').notNull(),
  customer_id: integer('customer_id').references(() => customersTable.id),
  lead_id: integer('lead_id').references(() => leadsTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const customersRelations = relations(customersTable, ({ many }) => ({
  tasks: many(tasksTable)
}));

export const leadsRelations = relations(leadsTable, ({ many }) => ({
  tasks: many(tasksTable)
}));

export const tasksRelations = relations(tasksTable, ({ one }) => ({
  customer: one(customersTable, {
    fields: [tasksTable.customer_id],
    references: [customersTable.id]
  }),
  lead: one(leadsTable, {
    fields: [tasksTable.lead_id],
    references: [leadsTable.id]
  })
}));

// TypeScript types for the table schemas
export type Customer = typeof customersTable.$inferSelect;
export type NewCustomer = typeof customersTable.$inferInsert;
export type Lead = typeof leadsTable.$inferSelect;
export type NewLead = typeof leadsTable.$inferInsert;
export type Task = typeof tasksTable.$inferSelect;
export type NewTask = typeof tasksTable.$inferInsert;

// Important: Export all tables and relations for proper query building
export const tables = {
  customers: customersTable,
  leads: leadsTable,
  tasks: tasksTable
};