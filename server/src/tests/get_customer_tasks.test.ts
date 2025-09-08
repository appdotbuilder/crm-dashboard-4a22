import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable, tasksTable, leadsTable } from '../db/schema';
import { type IdParam, type CreateCustomerInput, type CreateTaskInput } from '../schema';
import { getCustomerTasks } from '../handlers/get_customer_tasks';

// Test data setup
const testCustomer: CreateCustomerInput = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '123-456-7890',
  address: '123 Main St',
  notes: 'Test customer'
};

const testLead = {
  name: 'Jane Smith',
  email: 'jane@example.com',
  phone: '987-654-3210',
  source: 'website' as const,
  status: 'new' as const,
  notes: 'Test lead'
};

describe('getCustomerTasks', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when customer has no tasks', async () => {
    // Create customer
    const customerResult = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();
    
    const customer = customerResult[0];
    const input: IdParam = { id: customer.id };

    const result = await getCustomerTasks(input);
    
    expect(result).toEqual([]);
  });

  it('should return all tasks for a customer', async () => {
    // Create customer
    const customerResult = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();
    
    const customer = customerResult[0];

    // Create multiple tasks for this customer
    const task1: CreateTaskInput = {
      title: 'Task 1',
      description: 'First task',
      due_date: new Date('2024-01-15'),
      status: 'pending',
      customer_id: customer.id,
      lead_id: null
    };

    const task2: CreateTaskInput = {
      title: 'Task 2',
      description: 'Second task',
      due_date: new Date('2024-01-20'),
      status: 'in_progress',
      customer_id: customer.id,
      lead_id: null
    };

    await db.insert(tasksTable)
      .values([
        {
          title: task1.title,
          description: task1.description,
          due_date: task1.due_date,
          status: task1.status,
          customer_id: task1.customer_id,
          lead_id: task1.lead_id
        },
        {
          title: task2.title,
          description: task2.description,
          due_date: task2.due_date,
          status: task2.status,
          customer_id: task2.customer_id,
          lead_id: task2.lead_id
        }
      ])
      .execute();

    const input: IdParam = { id: customer.id };
    const result = await getCustomerTasks(input);

    expect(result).toHaveLength(2);
    
    // Verify task data
    const sortedTasks = result.sort((a, b) => a.title.localeCompare(b.title));
    
    expect(sortedTasks[0].title).toEqual('Task 1');
    expect(sortedTasks[0].description).toEqual('First task');
    expect(sortedTasks[0].status).toEqual('pending');
    expect(sortedTasks[0].customer_id).toEqual(customer.id);
    expect(sortedTasks[0].lead_id).toBeNull();
    expect(sortedTasks[0].due_date).toBeInstanceOf(Date);
    expect(sortedTasks[0].created_at).toBeInstanceOf(Date);
    expect(sortedTasks[0].updated_at).toBeInstanceOf(Date);

    expect(sortedTasks[1].title).toEqual('Task 2');
    expect(sortedTasks[1].description).toEqual('Second task');
    expect(sortedTasks[1].status).toEqual('in_progress');
    expect(sortedTasks[1].customer_id).toEqual(customer.id);
    expect(sortedTasks[1].lead_id).toBeNull();
  });

  it('should only return tasks for the specified customer', async () => {
    // Create two customers
    const customer1Result = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();
    
    const customer2Result = await db.insert(customersTable)
      .values({
        ...testCustomer,
        email: 'customer2@example.com',
        name: 'Customer 2'
      })
      .returning()
      .execute();
    
    const customer1 = customer1Result[0];
    const customer2 = customer2Result[0];

    // Create tasks for both customers
    await db.insert(tasksTable)
      .values([
        {
          title: 'Customer 1 Task',
          description: 'Task for customer 1',
          due_date: new Date('2024-01-15'),
          status: 'pending',
          customer_id: customer1.id,
          lead_id: null
        },
        {
          title: 'Customer 2 Task',
          description: 'Task for customer 2',
          due_date: new Date('2024-01-16'),
          status: 'completed',
          customer_id: customer2.id,
          lead_id: null
        }
      ])
      .execute();

    const input: IdParam = { id: customer1.id };
    const result = await getCustomerTasks(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Customer 1 Task');
    expect(result[0].customer_id).toEqual(customer1.id);
  });

  it('should not return tasks assigned to leads', async () => {
    // Create customer and lead
    const customerResult = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();
    
    const leadResult = await db.insert(leadsTable)
      .values(testLead)
      .returning()
      .execute();
    
    const customer = customerResult[0];
    const lead = leadResult[0];

    // Create tasks - one for customer, one for lead
    await db.insert(tasksTable)
      .values([
        {
          title: 'Customer Task',
          description: 'Task for customer',
          due_date: new Date('2024-01-15'),
          status: 'pending',
          customer_id: customer.id,
          lead_id: null
        },
        {
          title: 'Lead Task',
          description: 'Task for lead',
          due_date: new Date('2024-01-16'),
          status: 'pending',
          customer_id: null,
          lead_id: lead.id
        }
      ])
      .execute();

    const input: IdParam = { id: customer.id };
    const result = await getCustomerTasks(input);

    // Should only return the customer task, not the lead task
    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Customer Task');
    expect(result[0].customer_id).toEqual(customer.id);
    expect(result[0].lead_id).toBeNull();
  });

  it('should handle non-existent customer id gracefully', async () => {
    const nonExistentId = 99999;
    const input: IdParam = { id: nonExistentId };

    const result = await getCustomerTasks(input);
    
    expect(result).toEqual([]);
  });
});