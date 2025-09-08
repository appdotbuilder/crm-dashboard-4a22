import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type IdParam } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteLead = async (input: IdParam): Promise<{ success: boolean }> => {
  try {
    // Delete the lead record
    const result = await db.delete(leadsTable)
      .where(eq(leadsTable.id, input.id))
      .returning()
      .execute();

    // Check if a record was actually deleted
    if (result.length === 0) {
      throw new Error('Lead not found');
    }

    return { success: true };
  } catch (error) {
    console.error('Lead deletion failed:', error);
    throw error;
  }
};