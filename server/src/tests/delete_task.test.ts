import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type IdParam } from '../schema';
import { deleteTask } from '../handlers/delete_task';
import { eq } from 'drizzle-orm';

describe('deleteTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing task successfully', async () => {
    // Create a customer first
    const customer = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: '123-456-7890',
        address: '123 Test St',
        notes: 'Test customer'
      })
      .returning()
      .execute();

    // Create a task
    const task = await db.insert(tasksTable)
      .values({
        title: 'Test Task',
        description: 'Task to be deleted',
        due_date: new Date('2024-12-31'),
        status: 'pending',
        customer_id: customer[0].id,
        lead_id: null
      })
      .returning()
      .execute();

    const input: IdParam = { id: task[0].id };

    // Delete the task
    const result = await deleteTask(input);

    // Verify the result
    expect(result.success).toBe(true);

    // Verify the task was actually deleted from the database
    const deletedTask = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, task[0].id))
      .execute();

    expect(deletedTask).toHaveLength(0);
  });

  it('should delete a task associated with a lead', async () => {
    // Create a lead first
    const lead = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'lead@test.com',
        phone: '987-654-3210',
        source: 'website',
        status: 'new',
        notes: 'Test lead'
      })
      .returning()
      .execute();

    // Create a task associated with the lead
    const task = await db.insert(tasksTable)
      .values({
        title: 'Lead Task',
        description: 'Task for lead',
        due_date: new Date('2024-12-25'),
        status: 'in_progress',
        customer_id: null,
        lead_id: lead[0].id
      })
      .returning()
      .execute();

    const input: IdParam = { id: task[0].id };

    // Delete the task
    const result = await deleteTask(input);

    // Verify the result
    expect(result.success).toBe(true);

    // Verify the task was actually deleted from the database
    const deletedTask = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, task[0].id))
      .execute();

    expect(deletedTask).toHaveLength(0);
  });

  it('should throw error when trying to delete non-existent task', async () => {
    const input: IdParam = { id: 99999 };

    // Attempt to delete non-existent task should throw error
    await expect(deleteTask(input)).rejects.toThrow(/Task with id 99999 not found/i);
  });

  it('should not affect other tasks when deleting one task', async () => {
    // Create a customer first
    const customer = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: '123-456-7890',
        address: '123 Test St',
        notes: 'Test customer'
      })
      .returning()
      .execute();

    // Create multiple tasks
    const tasks = await db.insert(tasksTable)
      .values([
        {
          title: 'Task 1',
          description: 'First task',
          due_date: new Date('2024-12-31'),
          status: 'pending',
          customer_id: customer[0].id,
          lead_id: null
        },
        {
          title: 'Task 2',
          description: 'Second task',
          due_date: new Date('2024-12-25'),
          status: 'in_progress',
          customer_id: customer[0].id,
          lead_id: null
        },
        {
          title: 'Task 3',
          description: 'Third task',
          due_date: new Date('2024-12-20'),
          status: 'completed',
          customer_id: customer[0].id,
          lead_id: null
        }
      ])
      .returning()
      .execute();

    // Delete the middle task
    const input: IdParam = { id: tasks[1].id };
    const result = await deleteTask(input);

    expect(result.success).toBe(true);

    // Verify only the target task was deleted
    const remainingTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(remainingTasks).toHaveLength(2);
    expect(remainingTasks.map(t => t.id)).toEqual(
      expect.arrayContaining([tasks[0].id, tasks[2].id])
    );
    expect(remainingTasks.map(t => t.id)).not.toContain(tasks[1].id);
  });

  it('should handle task with minimal data correctly', async () => {
    // Create a lead first
    const lead = await db.insert(leadsTable)
      .values({
        name: 'Minimal Lead',
        email: 'minimal@test.com',
        phone: null,
        source: 'cold_call',
        status: 'contacted',
        notes: null
      })
      .returning()
      .execute();

    // Create a task with minimal required data
    const task = await db.insert(tasksTable)
      .values({
        title: 'Minimal Task',
        description: null,
        due_date: null,
        status: 'pending',
        customer_id: null,
        lead_id: lead[0].id
      })
      .returning()
      .execute();

    const input: IdParam = { id: task[0].id };

    // Delete the task
    const result = await deleteTask(input);

    // Verify the result
    expect(result.success).toBe(true);

    // Verify the task was actually deleted from the database
    const deletedTask = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, task[0].id))
      .execute();

    expect(deletedTask).toHaveLength(0);
  });
});