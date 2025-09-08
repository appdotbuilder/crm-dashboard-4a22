import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type CreateCustomerInput } from '../schema';
import { createCustomer } from '../handlers/create_customer';
import { eq } from 'drizzle-orm';

// Simple test input with all required fields
const testInput: CreateCustomerInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1-555-123-4567',
  address: '123 Main St, Anytown, USA',
  notes: 'Important customer with special requirements'
};

// Test input with minimal required fields
const minimalInput: CreateCustomerInput = {
  name: 'Jane Smith',
  email: 'jane.smith@example.com',
  phone: null,
  address: null,
  notes: null
};

describe('createCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a customer with all fields', async () => {
    const result = await createCustomer(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Doe');
    expect(result.email).toEqual('john.doe@example.com');
    expect(result.phone).toEqual('+1-555-123-4567');
    expect(result.address).toEqual('123 Main St, Anytown, USA');
    expect(result.notes).toEqual('Important customer with special requirements');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a customer with minimal fields', async () => {
    const result = await createCustomer(minimalInput);

    // Basic field validation
    expect(result.name).toEqual('Jane Smith');
    expect(result.email).toEqual('jane.smith@example.com');
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.notes).toBeNull();
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save customer to database', async () => {
    const result = await createCustomer(testInput);

    // Query using proper drizzle syntax
    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, result.id))
      .execute();

    expect(customers).toHaveLength(1);
    expect(customers[0].name).toEqual('John Doe');
    expect(customers[0].email).toEqual('john.doe@example.com');
    expect(customers[0].phone).toEqual('+1-555-123-4567');
    expect(customers[0].address).toEqual('123 Main St, Anytown, USA');
    expect(customers[0].notes).toEqual('Important customer with special requirements');
    expect(customers[0].created_at).toBeInstanceOf(Date);
    expect(customers[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle duplicate email addresses', async () => {
    // First customer creation should succeed
    await createCustomer(testInput);

    // Second customer with same email should succeed (no unique constraint on email)
    const duplicateEmailInput = {
      ...testInput,
      name: 'Different Name'
    };

    const result = await createCustomer(duplicateEmailInput);
    expect(result.name).toEqual('Different Name');
    expect(result.email).toEqual(testInput.email);
  });

  it('should create customers with different timestamps', async () => {
    const customer1 = await createCustomer(testInput);
    
    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const customer2 = await createCustomer(minimalInput);

    expect(customer1.id).not.toEqual(customer2.id);
    expect(customer1.created_at.getTime()).toBeLessThanOrEqual(customer2.created_at.getTime());
  });
});