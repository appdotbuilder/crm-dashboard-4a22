import { z } from 'zod';

// Enums for status fields
export const leadStatusEnum = z.enum(['new', 'contacted', 'qualified']);
export const leadSourceEnum = z.enum(['website', 'referral', 'social_media', 'cold_call', 'advertisement']);
export const taskStatusEnum = z.enum(['pending', 'in_progress', 'completed']);

// Customer schema
export const customerSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Customer = z.infer<typeof customerSchema>;

// Lead schema
export const leadSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  source: leadSourceEnum,
  status: leadStatusEnum,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Lead = z.infer<typeof leadSchema>;

// Task schema
export const taskSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  due_date: z.coerce.date().nullable(),
  status: taskStatusEnum,
  customer_id: z.number().nullable(),
  lead_id: z.number().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Task = z.infer<typeof taskSchema>;

// Input schemas for creating entities
export const createCustomerInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  notes: z.string().nullable()
});

export type CreateCustomerInput = z.infer<typeof createCustomerInputSchema>;

export const createLeadInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable(),
  source: leadSourceEnum,
  status: leadStatusEnum.default('new'),
  notes: z.string().nullable()
});

export type CreateLeadInput = z.infer<typeof createLeadInputSchema>;

export const createTaskInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable(),
  due_date: z.coerce.date().nullable(),
  status: taskStatusEnum.default('pending'),
  customer_id: z.number().nullable(),
  lead_id: z.number().nullable()
}).refine(
  (data) => data.customer_id !== null || data.lead_id !== null,
  {
    message: "Task must be related to either a customer or a lead",
    path: ["customer_id"]
  }
);

export type CreateTaskInput = z.infer<typeof createTaskInputSchema>;

// Input schemas for updating entities
export const updateCustomerInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateCustomerInput = z.infer<typeof updateCustomerInputSchema>;

export const updateLeadInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  source: leadSourceEnum.optional(),
  status: leadStatusEnum.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateLeadInput = z.infer<typeof updateLeadInputSchema>;

export const updateTaskInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  due_date: z.coerce.date().nullable().optional(),
  status: taskStatusEnum.optional(),
  customer_id: z.number().nullable().optional(),
  lead_id: z.number().nullable().optional()
});

export type UpdateTaskInput = z.infer<typeof updateTaskInputSchema>;

// ID parameter schema for queries
export const idParamSchema = z.object({
  id: z.number()
});

export type IdParam = z.infer<typeof idParamSchema>;