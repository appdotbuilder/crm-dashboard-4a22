import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type IdParam } from '../schema';
import { getTask } from '../handlers/get_task';

describe('getTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return a task when found', async () => {
    // Create prerequisite customer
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

    // Create task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Test Task',
        description: 'A task for testing',
        due_date: new Date('2024-12-31'),
        status: 'pending',
        customer_id: customerResult[0].id,
        lead_id: null
      })
      .returning()
      .execute();

    const input: IdParam = { id: taskResult[0].id };
    const result = await getTask(input);

    // Verify task is returned with all fields
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(taskResult[0].id);
    expect(result!.title).toEqual('Test Task');
    expect(result!.description).toEqual('A task for testing');
    expect(result!.due_date).toBeInstanceOf(Date);
    expect(result!.status).toEqual('pending');
    expect(result!.customer_id).toEqual(customerResult[0].id);
    expect(result!.lead_id).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return task with lead relationship', async () => {
    // Create prerequisite lead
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

    // Create task related to lead
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Lead Follow-up',
        description: 'Follow up with potential customer',
        due_date: null,
        status: 'in_progress',
        customer_id: null,
        lead_id: leadResult[0].id
      })
      .returning()
      .execute();

    const input: IdParam = { id: taskResult[0].id };
    const result = await getTask(input);

    // Verify task with lead relationship
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(taskResult[0].id);
    expect(result!.title).toEqual('Lead Follow-up');
    expect(result!.description).toEqual('Follow up with potential customer');
    expect(result!.due_date).toBeNull();
    expect(result!.status).toEqual('in_progress');
    expect(result!.customer_id).toBeNull();
    expect(result!.lead_id).toEqual(leadResult[0].id);
  });

  it('should return null when task not found', async () => {
    const input: IdParam = { id: 99999 };
    const result = await getTask(input);

    expect(result).toBeNull();
  });

  it('should handle completed task status', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Another Customer',
        email: 'another@test.com'
      })
      .returning()
      .execute();

    // Create completed task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Completed Task',
        description: 'This task is done',
        due_date: new Date('2024-01-01'),
        status: 'completed',
        customer_id: customerResult[0].id,
        lead_id: null
      })
      .returning()
      .execute();

    const input: IdParam = { id: taskResult[0].id };
    const result = await getTask(input);

    expect(result).not.toBeNull();
    expect(result!.status).toEqual('completed');
    expect(result!.title).toEqual('Completed Task');
  });

  it('should handle task with minimal data', async () => {
    // Create prerequisite lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Minimal Lead',
        email: 'minimal@test.com',
        source: 'referral',
        status: 'qualified'
      })
      .returning()
      .execute();

    // Create task with minimal required data
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Minimal Task',
        lead_id: leadResult[0].id
        // description, due_date, customer_id are null/default
        // status will default to 'pending'
      })
      .returning()
      .execute();

    const input: IdParam = { id: taskResult[0].id };
    const result = await getTask(input);

    expect(result).not.toBeNull();
    expect(result!.title).toEqual('Minimal Task');
    expect(result!.description).toBeNull();
    expect(result!.due_date).toBeNull();
    expect(result!.status).toEqual('pending'); // Default value
    expect(result!.customer_id).toBeNull();
    expect(result!.lead_id).toEqual(leadResult[0].id);
  });
});