import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable, leadsTable, tasksTable } from '../db/schema';
import { type CreateCustomerInput, type CreateLeadInput, type CreateTaskInput } from '../schema';
import { getTasks } from '../handlers/get_tasks';

// Test data
const testCustomer: CreateCustomerInput = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  address: '123 Main St',
  notes: 'Test customer'
};

const testLead: CreateLeadInput = {
  name: 'Jane Smith',
  email: 'jane@example.com',
  phone: '+0987654321',
  source: 'website',
  status: 'new',
  notes: 'Test lead'
};

describe('getTasks', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no tasks exist', async () => {
    const result = await getTasks();
    expect(result).toEqual([]);
  });

  it('should fetch all tasks with customer relationship', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: testCustomer.name,
        email: testCustomer.email,
        phone: testCustomer.phone,
        address: testCustomer.address,
        notes: testCustomer.notes
      })
      .returning()
      .execute();

    const customerId = customerResult[0].id;

    // Create task linked to customer
    const taskInput: CreateTaskInput = {
      title: 'Customer Task',
      description: 'Task for customer',
      due_date: new Date('2024-12-31'),
      status: 'pending',
      customer_id: customerId,
      lead_id: null
    };

    await db.insert(tasksTable)
      .values({
        title: taskInput.title,
        description: taskInput.description,
        due_date: taskInput.due_date,
        status: taskInput.status,
        customer_id: taskInput.customer_id,
        lead_id: taskInput.lead_id
      })
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Customer Task');
    expect(result[0].description).toEqual('Task for customer');
    expect(result[0].due_date).toBeInstanceOf(Date);
    expect(result[0].status).toEqual('pending');
    expect(result[0].customer_id).toEqual(customerId);
    expect(result[0].lead_id).toBeNull();
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should fetch all tasks with lead relationship', async () => {
    // Create prerequisite lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: testLead.name,
        email: testLead.email,
        phone: testLead.phone,
        source: testLead.source,
        status: testLead.status,
        notes: testLead.notes
      })
      .returning()
      .execute();

    const leadId = leadResult[0].id;

    // Create task linked to lead
    const taskInput: CreateTaskInput = {
      title: 'Lead Task',
      description: 'Task for lead',
      due_date: null,
      status: 'in_progress',
      customer_id: null,
      lead_id: leadId
    };

    await db.insert(tasksTable)
      .values({
        title: taskInput.title,
        description: taskInput.description,
        due_date: taskInput.due_date,
        status: taskInput.status,
        customer_id: taskInput.customer_id,
        lead_id: taskInput.lead_id
      })
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Lead Task');
    expect(result[0].description).toEqual('Task for lead');
    expect(result[0].due_date).toBeNull();
    expect(result[0].status).toEqual('in_progress');
    expect(result[0].customer_id).toBeNull();
    expect(result[0].lead_id).toEqual(leadId);
  });

  it('should fetch multiple tasks with different statuses', async () => {
    // Create prerequisite customer and lead
    const customerResult = await db.insert(customersTable)
      .values({
        name: testCustomer.name,
        email: testCustomer.email,
        phone: testCustomer.phone,
        address: testCustomer.address,
        notes: testCustomer.notes
      })
      .returning()
      .execute();

    const leadResult = await db.insert(leadsTable)
      .values({
        name: testLead.name,
        email: testLead.email,
        phone: testLead.phone,
        source: testLead.source,
        status: testLead.status,
        notes: testLead.notes
      })
      .returning()
      .execute();

    const customerId = customerResult[0].id;
    const leadId = leadResult[0].id;

    // Create multiple tasks with different statuses
    const tasks = [
      {
        title: 'Pending Task',
        description: 'A pending task',
        due_date: new Date('2024-12-25'),
        status: 'pending' as const,
        customer_id: customerId,
        lead_id: null
      },
      {
        title: 'In Progress Task',
        description: 'Task in progress',
        due_date: new Date('2024-12-20'),
        status: 'in_progress' as const,
        customer_id: null,
        lead_id: leadId
      },
      {
        title: 'Completed Task',
        description: null,
        due_date: null,
        status: 'completed' as const,
        customer_id: customerId,
        lead_id: null
      }
    ];

    for (const task of tasks) {
      await db.insert(tasksTable).values(task).execute();
    }

    const result = await getTasks();

    expect(result).toHaveLength(3);
    
    // Check that all tasks are returned
    const titles = result.map(task => task.title).sort();
    expect(titles).toEqual(['Completed Task', 'In Progress Task', 'Pending Task']);

    // Check status variety
    const statuses = result.map(task => task.status).sort();
    expect(statuses).toEqual(['completed', 'in_progress', 'pending']);

    // Verify all tasks have required fields
    result.forEach(task => {
      expect(task.id).toBeDefined();
      expect(task.title).toBeDefined();
      expect(task.status).toBeDefined();
      expect(task.created_at).toBeInstanceOf(Date);
      expect(task.updated_at).toBeInstanceOf(Date);
      // Either customer_id or lead_id should be set (but not both)
      expect(
        (task.customer_id !== null && task.lead_id === null) ||
        (task.customer_id === null && task.lead_id !== null)
      ).toBe(true);
    });
  });

  it('should handle tasks with null optional fields', async () => {
    // Create prerequisite customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: testCustomer.name,
        email: testCustomer.email,
        phone: testCustomer.phone,
        address: testCustomer.address,
        notes: testCustomer.notes
      })
      .returning()
      .execute();

    const customerId = customerResult[0].id;

    // Create task with minimal fields (nulls for optional fields)
    await db.insert(tasksTable)
      .values({
        title: 'Minimal Task',
        description: null,
        due_date: null,
        status: 'pending',
        customer_id: customerId,
        lead_id: null
      })
      .execute();

    const result = await getTasks();

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Minimal Task');
    expect(result[0].description).toBeNull();
    expect(result[0].due_date).toBeNull();
    expect(result[0].status).toEqual('pending');
    expect(result[0].customer_id).toEqual(customerId);
    expect(result[0].lead_id).toBeNull();
  });
});