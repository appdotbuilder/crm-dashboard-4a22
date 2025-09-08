import { db } from '../db';
import { leadsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type IdParam, type Lead } from '../schema';

export const getLead = async (input: IdParam): Promise<Lead | null> => {
  try {
    // Query for a single lead by ID
    const results = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, input.id))
      .limit(1)
      .execute();

    // Return the lead if found, otherwise null
    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Lead retrieval failed:', error);
    throw error;
  }
};