import { db } from '../db';
import { customersTable, tasksTable } from '../db/schema';
import { type IdParam } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteCustomer = async (input: IdParam): Promise<{ success: boolean }> => {
  try {
    // First, update any tasks that reference this customer to set customer_id to null
    await db.update(tasksTable)
      .set({ customer_id: null })
      .where(eq(tasksTable.customer_id, input.id))
      .execute();

    // Then delete the customer
    const result = await db.delete(customersTable)
      .where(eq(customersTable.id, input.id))
      .execute();

    // Check if any rows were affected (customer existed and was deleted)
    const success = result.rowCount !== null && result.rowCount > 0;

    return { success };
  } catch (error) {
    console.error('Customer deletion failed:', error);
    throw error;
  }
};