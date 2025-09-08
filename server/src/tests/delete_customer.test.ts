import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable, tasksTable } from '../db/schema';
import { type IdParam, type CreateCustomerInput } from '../schema';
import { deleteCustomer } from '../handlers/delete_customer';
import { eq } from 'drizzle-orm';

// Test data
const testCustomer: CreateCustomerInput = {
  name: 'Test Customer',
  email: 'test@example.com',
  phone: '+1234567890',
  address: '123 Test Street',
  notes: 'Test customer for deletion'
};

const testCustomerMinimal: CreateCustomerInput = {
  name: 'Minimal Customer',
  email: 'minimal@example.com',
  phone: null,
  address: null,
  notes: null
};

describe('deleteCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing customer', async () => {
    // Create a customer to delete
    const [createdCustomer] = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();

    const input: IdParam = { id: createdCustomer.id };

    // Delete the customer
    const result = await deleteCustomer(input);

    expect(result.success).toBe(true);

    // Verify customer is deleted from database
    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, createdCustomer.id))
      .execute();

    expect(customers).toHaveLength(0);
  });

  it('should delete a customer with minimal data', async () => {
    // Create a customer with minimal data
    const [createdCustomer] = await db.insert(customersTable)
      .values(testCustomerMinimal)
      .returning()
      .execute();

    const input: IdParam = { id: createdCustomer.id };

    // Delete the customer
    const result = await deleteCustomer(input);

    expect(result.success).toBe(true);

    // Verify customer is deleted from database
    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, createdCustomer.id))
      .execute();

    expect(customers).toHaveLength(0);
  });

  it('should return false when trying to delete non-existent customer', async () => {
    const input: IdParam = { id: 99999 }; // Non-existent ID

    const result = await deleteCustomer(input);

    expect(result.success).toBe(false);
  });

  it('should delete customer with associated tasks', async () => {
    // Create a customer first
    const [createdCustomer] = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();

    // Create a task associated with the customer
    await db.insert(tasksTable)
      .values({
        title: 'Test Task',
        description: 'Task for customer deletion test',
        due_date: new Date('2024-12-31'),
        status: 'pending',
        customer_id: createdCustomer.id,
        lead_id: null
      })
      .execute();

    const input: IdParam = { id: createdCustomer.id };

    // Delete the customer (should succeed due to cascade or nullify)
    const result = await deleteCustomer(input);

    expect(result.success).toBe(true);

    // Verify customer is deleted
    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, createdCustomer.id))
      .execute();

    expect(customers).toHaveLength(0);

    // Verify task still exists but customer_id is now null
    const allTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(allTasks).toHaveLength(1);
    expect(allTasks[0].customer_id).toBeNull();
    expect(allTasks[0].title).toBe('Test Task');
  });

  it('should handle multiple customers correctly', async () => {
    // Create multiple customers
    const [customer1] = await db.insert(customersTable)
      .values({ ...testCustomer, email: 'customer1@example.com' })
      .returning()
      .execute();

    const [customer2] = await db.insert(customersTable)
      .values({ ...testCustomer, email: 'customer2@example.com' })
      .returning()
      .execute();

    // Delete first customer
    const result1 = await deleteCustomer({ id: customer1.id });
    expect(result1.success).toBe(true);

    // Verify first customer is deleted, second still exists
    const remainingCustomers = await db.select()
      .from(customersTable)
      .execute();

    expect(remainingCustomers).toHaveLength(1);
    expect(remainingCustomers[0].id).toBe(customer2.id);

    // Delete second customer
    const result2 = await deleteCustomer({ id: customer2.id });
    expect(result2.success).toBe(true);

    // Verify no customers remain
    const finalCustomers = await db.select()
      .from(customersTable)
      .execute();

    expect(finalCustomers).toHaveLength(0);
  });

  it('should handle zero ID correctly', async () => {
    const input: IdParam = { id: 0 };

    const result = await deleteCustomer(input);

    expect(result.success).toBe(false);
  });

  it('should handle negative ID correctly', async () => {
    const input: IdParam = { id: -1 };

    const result = await deleteCustomer(input);

    expect(result.success).toBe(false);
  });
});