import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { getCustomers } from '../handlers/get_customers';

describe('getCustomers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no customers exist', async () => {
    const result = await getCustomers();

    expect(result).toEqual([]);
  });

  it('should return all customers', async () => {
    // Insert test customers
    await db.insert(customersTable)
      .values([
        {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '555-1234',
          address: '123 Main St',
          notes: 'Important customer'
        },
        {
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone: null,
          address: null,
          notes: null
        },
        {
          name: 'Bob Wilson',
          email: 'bob@example.com',
          phone: '555-5678',
          address: '456 Oak Ave',
          notes: 'Frequent buyer'
        }
      ])
      .execute();

    const result = await getCustomers();

    expect(result).toHaveLength(3);
    
    // Check first customer
    const johnCustomer = result.find(c => c.name === 'John Doe');
    expect(johnCustomer).toBeDefined();
    expect(johnCustomer?.email).toEqual('john@example.com');
    expect(johnCustomer?.phone).toEqual('555-1234');
    expect(johnCustomer?.address).toEqual('123 Main St');
    expect(johnCustomer?.notes).toEqual('Important customer');
    expect(johnCustomer?.id).toBeDefined();
    expect(johnCustomer?.created_at).toBeInstanceOf(Date);
    expect(johnCustomer?.updated_at).toBeInstanceOf(Date);

    // Check customer with null fields
    const janeCustomer = result.find(c => c.name === 'Jane Smith');
    expect(janeCustomer).toBeDefined();
    expect(janeCustomer?.email).toEqual('jane@example.com');
    expect(janeCustomer?.phone).toBeNull();
    expect(janeCustomer?.address).toBeNull();
    expect(janeCustomer?.notes).toBeNull();

    // Check third customer
    const bobCustomer = result.find(c => c.name === 'Bob Wilson');
    expect(bobCustomer).toBeDefined();
    expect(bobCustomer?.email).toEqual('bob@example.com');
    expect(bobCustomer?.phone).toEqual('555-5678');
    expect(bobCustomer?.address).toEqual('456 Oak Ave');
    expect(bobCustomer?.notes).toEqual('Frequent buyer');
  });

  it('should return customers in database order', async () => {
    // Insert customers in specific order
    const insertedCustomers = await db.insert(customersTable)
      .values([
        { name: 'First Customer', email: 'first@example.com' },
        { name: 'Second Customer', email: 'second@example.com' },
        { name: 'Third Customer', email: 'third@example.com' }
      ])
      .returning()
      .execute();

    const result = await getCustomers();

    expect(result).toHaveLength(3);
    expect(result[0].name).toEqual('First Customer');
    expect(result[1].name).toEqual('Second Customer');
    expect(result[2].name).toEqual('Third Customer');

    // Verify IDs match insertion order
    expect(result[0].id).toEqual(insertedCustomers[0].id);
    expect(result[1].id).toEqual(insertedCustomers[1].id);
    expect(result[2].id).toEqual(insertedCustomers[2].id);
  });

  it('should handle customers with various field combinations', async () => {
    // Insert customers with different field combinations
    await db.insert(customersTable)
      .values([
        {
          name: 'Minimal Customer',
          email: 'minimal@example.com',
          phone: null,
          address: null,
          notes: null
        },
        {
          name: 'Phone Only Customer',
          email: 'phone@example.com',
          phone: '555-0000',
          address: null,
          notes: null
        },
        {
          name: 'Complete Customer',
          email: 'complete@example.com',
          phone: '555-9999',
          address: '789 Pine St, Suite 100',
          notes: 'VIP customer with special requirements'
        }
      ])
      .execute();

    const result = await getCustomers();

    expect(result).toHaveLength(3);

    // Verify each customer has correct field values
    const customers = result.reduce((acc, customer) => {
      acc[customer.name] = customer;
      return acc;
    }, {} as Record<string, any>);

    // Minimal customer
    expect(customers['Minimal Customer'].phone).toBeNull();
    expect(customers['Minimal Customer'].address).toBeNull();
    expect(customers['Minimal Customer'].notes).toBeNull();

    // Phone only customer
    expect(customers['Phone Only Customer'].phone).toEqual('555-0000');
    expect(customers['Phone Only Customer'].address).toBeNull();
    expect(customers['Phone Only Customer'].notes).toBeNull();

    // Complete customer
    expect(customers['Complete Customer'].phone).toEqual('555-9999');
    expect(customers['Complete Customer'].address).toEqual('789 Pine St, Suite 100');
    expect(customers['Complete Customer'].notes).toEqual('VIP customer with special requirements');
  });
});