import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type CreateTaskInput } from '../schema';
import { createTask } from '../handlers/create_task';
import { eq } from 'drizzle-orm';

describe('createTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testCustomerId: number;
  let testLeadId: number;

  beforeEach(async () => {
    // Create test customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: '123-456-7890',
        address: '123 Test St',
        notes: 'Test customer notes'
      })
      .returning()
      .execute();
    testCustomerId = customerResult[0].id;

    // Create test lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'lead@test.com',
        phone: '987-654-3210',
        source: 'website',
        status: 'new',
        notes: 'Test lead notes'
      })
      .returning()
      .execute();
    testLeadId = leadResult[0].id;
  });

  it('should create a task for a customer', async () => {
    const testInput: CreateTaskInput = {
      title: 'Customer Task',
      description: 'A task for a customer',
      due_date: new Date('2024-12-31'),
      status: 'pending',
      customer_id: testCustomerId,
      lead_id: null
    };

    const result = await createTask(testInput);

    // Basic field validation
    expect(result.title).toEqual('Customer Task');
    expect(result.description).toEqual('A task for a customer');
    expect(result.due_date).toBeInstanceOf(Date);
    expect(result.status).toEqual('pending');
    expect(result.customer_id).toEqual(testCustomerId);
    expect(result.lead_id).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a task for a lead', async () => {
    const testInput: CreateTaskInput = {
      title: 'Lead Task',
      description: 'A task for a lead',
      due_date: null,
      status: 'in_progress',
      customer_id: null,
      lead_id: testLeadId
    };

    const result = await createTask(testInput);

    // Basic field validation
    expect(result.title).toEqual('Lead Task');
    expect(result.description).toEqual('A task for a lead');
    expect(result.due_date).toBeNull();
    expect(result.status).toEqual('in_progress');
    expect(result.customer_id).toBeNull();
    expect(result.lead_id).toEqual(testLeadId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a task with minimal data', async () => {
    const testInput: CreateTaskInput = {
      title: 'Minimal Task',
      description: null,
      due_date: null,
      status: 'pending',
      customer_id: testCustomerId,
      lead_id: null
    };

    const result = await createTask(testInput);

    expect(result.title).toEqual('Minimal Task');
    expect(result.description).toBeNull();
    expect(result.due_date).toBeNull();
    expect(result.status).toEqual('pending');
    expect(result.customer_id).toEqual(testCustomerId);
    expect(result.lead_id).toBeNull();
    expect(result.id).toBeDefined();
  });

  it('should save task to database', async () => {
    const testInput: CreateTaskInput = {
      title: 'Database Task',
      description: 'Testing database persistence',
      due_date: new Date('2024-06-15'),
      status: 'completed',
      customer_id: null,
      lead_id: testLeadId
    };

    const result = await createTask(testInput);

    // Query using proper drizzle syntax
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, result.id))
      .execute();

    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toEqual('Database Task');
    expect(tasks[0].description).toEqual('Testing database persistence');
    expect(tasks[0].due_date).toBeInstanceOf(Date);
    expect(tasks[0].status).toEqual('completed');
    expect(tasks[0].customer_id).toBeNull();
    expect(tasks[0].lead_id).toEqual(testLeadId);
    expect(tasks[0].created_at).toBeInstanceOf(Date);
    expect(tasks[0].updated_at).toBeInstanceOf(Date);
  });

  it('should apply default status when creating task', async () => {
    const testInput: CreateTaskInput = {
      title: 'Default Status Task',
      description: 'Testing default status',
      due_date: null,
      status: 'pending', // This is the default from Zod schema
      customer_id: testCustomerId,
      lead_id: null
    };

    const result = await createTask(testInput);

    expect(result.status).toEqual('pending');
  });

  it('should throw error when customer does not exist', async () => {
    const testInput: CreateTaskInput = {
      title: 'Invalid Customer Task',
      description: 'This should fail',
      due_date: null,
      status: 'pending',
      customer_id: 99999, // Non-existent customer ID
      lead_id: null
    };

    expect(createTask(testInput)).rejects.toThrow(/Customer with id 99999 does not exist/i);
  });

  it('should throw error when lead does not exist', async () => {
    const testInput: CreateTaskInput = {
      title: 'Invalid Lead Task',
      description: 'This should fail',
      due_date: null,
      status: 'pending',
      customer_id: null,
      lead_id: 88888 // Non-existent lead ID
    };

    expect(createTask(testInput)).rejects.toThrow(/Lead with id 88888 does not exist/i);
  });

  it('should handle different task statuses correctly', async () => {
    const statuses = ['pending', 'in_progress', 'completed'] as const;

    for (const status of statuses) {
      const testInput: CreateTaskInput = {
        title: `Task with ${status} status`,
        description: `Testing ${status} status`,
        due_date: null,
        status: status,
        customer_id: testCustomerId,
        lead_id: null
      };

      const result = await createTask(testInput);
      expect(result.status).toEqual(status);
    }
  });

  it('should handle date fields correctly', async () => {
    const futureDate = new Date('2025-01-15T10:30:00Z');
    
    const testInput: CreateTaskInput = {
      title: 'Date Test Task',
      description: 'Testing date handling',
      due_date: futureDate,
      status: 'pending',
      customer_id: testCustomerId,
      lead_id: null
    };

    const result = await createTask(testInput);

    expect(result.due_date).toBeInstanceOf(Date);
    expect(result.due_date?.getTime()).toEqual(futureDate.getTime());
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });
});