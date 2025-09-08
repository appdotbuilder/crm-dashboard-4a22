import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type UpdateTaskInput, type CreateCustomerInput, type CreateLeadInput } from '../schema';
import { updateTask } from '../handlers/update_task';
import { eq } from 'drizzle-orm';

describe('updateTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a task with customer_id', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: '123-456-7890',
        address: '123 Test St',
        notes: 'Test notes'
      })
      .returning()
      .execute();
    const customer = customerResult[0];

    // Create initial task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        due_date: new Date('2024-01-15'),
        status: 'pending',
        customer_id: customer.id,
        lead_id: null
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Update task
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      title: 'Updated Task Title',
      description: 'Updated description',
      status: 'in_progress'
    };

    const result = await updateTask(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(originalTask.id);
    expect(result.title).toEqual('Updated Task Title');
    expect(result.description).toEqual('Updated description');
    expect(result.status).toEqual('in_progress');
    expect(result.customer_id).toEqual(customer.id);
    expect(result.lead_id).toBeNull();
    expect(result.created_at).toEqual(originalTask.created_at);
    expect(result.updated_at).not.toEqual(originalTask.updated_at);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update a task with lead_id', async () => {
    // Create prerequisite lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'lead@test.com',
        phone: '987-654-3210',
        source: 'website',
        status: 'new',
        notes: 'Lead notes'
      })
      .returning()
      .execute();
    const lead = leadResult[0];

    // Create initial task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        due_date: new Date('2024-01-15'),
        status: 'pending',
        customer_id: null,
        lead_id: lead.id
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Update task
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      title: 'Updated Lead Task',
      status: 'completed',
      due_date: new Date('2024-02-20')
    };

    const result = await updateTask(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(originalTask.id);
    expect(result.title).toEqual('Updated Lead Task');
    expect(result.description).toEqual(originalTask.description); // Unchanged
    expect(result.status).toEqual('completed');
    expect(result.due_date).toEqual(new Date('2024-02-20'));
    expect(result.customer_id).toBeNull();
    expect(result.lead_id).toEqual(lead.id);
    expect(result.updated_at).not.toEqual(originalTask.updated_at);
  });

  it('should update only specified fields', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: null,
        address: null,
        notes: null
      })
      .returning()
      .execute();
    const customer = customerResult[0];

    // Create initial task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        due_date: new Date('2024-01-15'),
        status: 'pending',
        customer_id: customer.id,
        lead_id: null
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Update only title
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      title: 'Only Title Changed'
    };

    const result = await updateTask(updateInput);

    // Verify only title changed, other fields unchanged
    expect(result.title).toEqual('Only Title Changed');
    expect(result.description).toEqual(originalTask.description);
    expect(result.due_date).toEqual(originalTask.due_date);
    expect(result.status).toEqual(originalTask.status);
    expect(result.customer_id).toEqual(originalTask.customer_id);
    expect(result.lead_id).toEqual(originalTask.lead_id);
    expect(result.updated_at).not.toEqual(originalTask.updated_at);
  });

  it('should handle null values correctly', async () => {
    // Create prerequisite lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'lead@test.com',
        phone: null,
        source: 'referral',
        status: 'contacted',
        notes: null
      })
      .returning()
      .execute();
    const lead = leadResult[0];

    // Create initial task with values
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Task with Values',
        description: 'Has description',
        due_date: new Date('2024-01-15'),
        status: 'in_progress',
        customer_id: null,
        lead_id: lead.id
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Update to null values
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      description: null,
      due_date: null
    };

    const result = await updateTask(updateInput);

    // Verify null values set correctly
    expect(result.description).toBeNull();
    expect(result.due_date).toBeNull();
    expect(result.title).toEqual(originalTask.title); // Unchanged
    expect(result.status).toEqual(originalTask.status); // Unchanged
    expect(result.lead_id).toEqual(originalTask.lead_id); // Unchanged
  });

  it('should save updated task to database', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: null,
        address: null,
        notes: null
      })
      .returning()
      .execute();
    const customer = customerResult[0];

    // Create initial task
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        due_date: null,
        status: 'pending',
        customer_id: customer.id,
        lead_id: null
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Update task
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      title: 'Database Updated Task',
      status: 'completed'
    };

    await updateTask(updateInput);

    // Verify changes in database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, originalTask.id))
      .execute();

    expect(tasks).toHaveLength(1);
    const dbTask = tasks[0];
    expect(dbTask.title).toEqual('Database Updated Task');
    expect(dbTask.status).toEqual('completed');
    expect(dbTask.description).toEqual(originalTask.description);
    expect(dbTask.updated_at).not.toEqual(originalTask.updated_at);
  });

  it('should switch task from customer to lead', async () => {
    // Create prerequisite customer and lead
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: null,
        address: null,
        notes: null
      })
      .returning()
      .execute();
    const customer = customerResult[0];

    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'lead@test.com',
        phone: null,
        source: 'website',
        status: 'new',
        notes: null
      })
      .returning()
      .execute();
    const lead = leadResult[0];

    // Create task assigned to customer
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Customer Task',
        description: 'Assigned to customer',
        due_date: null,
        status: 'pending',
        customer_id: customer.id,
        lead_id: null
      })
      .returning()
      .execute();
    const originalTask = taskResult[0];

    // Switch to lead
    const updateInput: UpdateTaskInput = {
      id: originalTask.id,
      customer_id: null,
      lead_id: lead.id
    };

    const result = await updateTask(updateInput);

    // Verify assignment changed
    expect(result.customer_id).toBeNull();
    expect(result.lead_id).toEqual(lead.id);
    expect(result.title).toEqual(originalTask.title); // Unchanged
  });

  it('should throw error for non-existent task', async () => {
    const updateInput: UpdateTaskInput = {
      id: 99999, // Non-existent ID
      title: 'Updated Title'
    };

    expect(updateTask(updateInput)).rejects.toThrow(/not found/i);
  });
});