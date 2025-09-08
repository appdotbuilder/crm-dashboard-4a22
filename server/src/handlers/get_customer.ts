import { db } from '../db';
import { customersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type IdParam, type Customer } from '../schema';

export const getCustomer = async (input: IdParam): Promise<Customer | null> => {
  try {
    const result = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, input.id))
      .execute();

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Customer retrieval failed:', error);
    throw error;
  }
};