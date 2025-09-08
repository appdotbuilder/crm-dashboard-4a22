import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type CreateLeadInput, type Lead } from '../schema';

export const createLead = async (input: CreateLeadInput): Promise<Lead> => {
  try {
    // Insert lead record
    const result = await db.insert(leadsTable)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone,
        source: input.source,
        status: input.status, // This has a default of 'new' from Zod schema
        notes: input.notes
      })
      .returning()
      .execute();

    // Return the created lead
    const lead = result[0];
    return lead;
  } catch (error) {
    console.error('Lead creation failed:', error);
    throw error;
  }
};