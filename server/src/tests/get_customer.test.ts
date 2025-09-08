import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type IdParam, type CreateCustomerInput } from '../schema';
import { getCustomer } from '../handlers/get_customer';

// Test customer data
const testCustomer: CreateCustomerInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1234567890',
  address: '123 Main St, City, State 12345',
  notes: 'Important client'
};

describe('getCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return customer when found', async () => {
    // Create a test customer
    const insertResult = await db.insert(customersTable)
      .values(testCustomer)
      .returning()
      .execute();
    
    const createdCustomer = insertResult[0];
    
    // Retrieve the customer
    const input: IdParam = { id: createdCustomer.id };
    const result = await getCustomer(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdCustomer.id);
    expect(result!.name).toEqual('John Doe');
    expect(result!.email).toEqual('john.doe@example.com');
    expect(result!.phone).toEqual('+1234567890');
    expect(result!.address).toEqual('123 Main St, City, State 12345');
    expect(result!.notes).toEqual('Important client');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when customer not found', async () => {
    const input: IdParam = { id: 999 };
    const result = await getCustomer(input);

    expect(result).toBeNull();
  });

  it('should handle customer with minimal data', async () => {
    // Create customer with only required fields
    const minimalCustomer: CreateCustomerInput = {
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: null,
      address: null,
      notes: null
    };

    const insertResult = await db.insert(customersTable)
      .values(minimalCustomer)
      .returning()
      .execute();
    
    const createdCustomer = insertResult[0];
    
    // Retrieve the customer
    const input: IdParam = { id: createdCustomer.id };
    const result = await getCustomer(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdCustomer.id);
    expect(result!.name).toEqual('Jane Smith');
    expect(result!.email).toEqual('jane@example.com');
    expect(result!.phone).toBeNull();
    expect(result!.address).toBeNull();
    expect(result!.notes).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return correct customer when multiple customers exist', async () => {
    // Create multiple customers
    const customer1Result = await db.insert(customersTable)
      .values({
        name: 'Customer One',
        email: 'one@example.com',
        phone: null,
        address: null,
        notes: null
      })
      .returning()
      .execute();

    const customer2Result = await db.insert(customersTable)
      .values({
        name: 'Customer Two',
        email: 'two@example.com',
        phone: null,
        address: null,
        notes: null
      })
      .returning()
      .execute();

    // Retrieve specific customer
    const input: IdParam = { id: customer2Result[0].id };
    const result = await getCustomer(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(customer2Result[0].id);
    expect(result!.name).toEqual('Customer Two');
    expect(result!.email).toEqual('two@example.com');
  });
});