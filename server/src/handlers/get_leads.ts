import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type Lead } from '../schema';

export const getLeads = async (): Promise<Lead[]> => {
  try {
    // Fetch all leads from the database
    const results = await db.select()
      .from(leadsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch leads:', error);
    throw error;
  }
};