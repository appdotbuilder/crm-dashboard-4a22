import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type CreateCustomerInput, type UpdateCustomerInput } from '../schema';
import { updateCustomer } from '../handlers/update_customer';
import { eq } from 'drizzle-orm';

// Test customer data
const testCustomer: CreateCustomerInput = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '555-0123',
  address: '123 Main St',
  notes: 'Test customer'
};

const createTestCustomer = async () => {
  const result = await db.insert(customersTable)
    .values({
      ...testCustomer,
      created_at: new Date(),
      updated_at: new Date()
    })
    .returning()
    .execute();
  
  return result[0];
};

describe('updateCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all customer fields', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: '555-9876',
      address: '456 Oak Ave',
      notes: 'Updated customer notes'
    };

    const result = await updateCustomer(updateInput);

    expect(result.id).toEqual(customer.id);
    expect(result.name).toEqual('Jane Smith');
    expect(result.email).toEqual('jane@example.com');
    expect(result.phone).toEqual('555-9876');
    expect(result.address).toEqual('456 Oak Ave');
    expect(result.notes).toEqual('Updated customer notes');
    expect(result.created_at).toEqual(customer.created_at);
    expect(result.updated_at).not.toEqual(customer.updated_at);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      name: 'Updated Name Only'
    };

    const result = await updateCustomer(updateInput);

    expect(result.name).toEqual('Updated Name Only');
    expect(result.email).toEqual(customer.email); // Unchanged
    expect(result.phone).toEqual(customer.phone); // Unchanged
    expect(result.address).toEqual(customer.address); // Unchanged
    expect(result.notes).toEqual(customer.notes); // Unchanged
    expect(result.updated_at).not.toEqual(customer.updated_at);
  });

  it('should update nullable fields to null', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      phone: null,
      address: null,
      notes: null
    };

    const result = await updateCustomer(updateInput);

    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.notes).toBeNull();
    expect(result.name).toEqual(customer.name); // Unchanged
    expect(result.email).toEqual(customer.email); // Unchanged
  });

  it('should save updated customer to database', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      name: 'Database Test Name',
      email: 'dbtest@example.com'
    };

    await updateCustomer(updateInput);

    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, customer.id))
      .execute();

    expect(customers).toHaveLength(1);
    expect(customers[0].name).toEqual('Database Test Name');
    expect(customers[0].email).toEqual('dbtest@example.com');
    expect(customers[0].phone).toEqual(customer.phone); // Unchanged
    expect(customers[0].updated_at).not.toEqual(customer.updated_at);
  });

  it('should throw error when customer does not exist', async () => {
    const updateInput: UpdateCustomerInput = {
      id: 99999,
      name: 'Non-existent Customer'
    };

    await expect(updateCustomer(updateInput)).rejects.toThrow(/Customer with id 99999 not found/i);
  });

  it('should handle partial updates with mixed field types', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      email: 'mixed@example.com',
      phone: null, // Set to null
      notes: 'New notes' // Update text
    };

    const result = await updateCustomer(updateInput);

    expect(result.name).toEqual(customer.name); // Unchanged
    expect(result.email).toEqual('mixed@example.com'); // Updated
    expect(result.phone).toBeNull(); // Set to null
    expect(result.address).toEqual(customer.address); // Unchanged
    expect(result.notes).toEqual('New notes'); // Updated
  });

  it('should update customer with minimum fields', async () => {
    const customer = await createTestCustomer();
    
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      name: 'Minimal Update'
    };

    const result = await updateCustomer(updateInput);

    expect(result.name).toEqual('Minimal Update');
    expect(result.email).toEqual(customer.email);
    expect(result.created_at).toEqual(customer.created_at);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(customer.updated_at.getTime());
  });

  it('should handle empty string values correctly', async () => {
    // Create customer with nullable fields populated
    const customerWithData = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        email: 'test@example.com',
        phone: '555-0000',
        address: '123 Test St',
        notes: 'Original notes',
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning()
      .execute();
    
    const customer = customerWithData[0];

    // Update with empty strings (should be treated as valid values, not null)
    const updateInput: UpdateCustomerInput = {
      id: customer.id,
      phone: '',
      address: '',
      notes: ''
    };

    const result = await updateCustomer(updateInput);

    expect(result.phone).toEqual('');
    expect(result.address).toEqual('');
    expect(result.notes).toEqual('');
  });
});