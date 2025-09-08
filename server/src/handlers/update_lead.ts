import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type UpdateLeadInput, type Lead } from '../schema';
import { eq } from 'drizzle-orm';

export const updateLead = async (input: UpdateLeadInput): Promise<Lead> => {
  try {
    // Build the update object with only the fields that are provided
    const updateFields: any = {};
    
    if (input.name !== undefined) {
      updateFields.name = input.name;
    }
    if (input.email !== undefined) {
      updateFields.email = input.email;
    }
    if (input.phone !== undefined) {
      updateFields.phone = input.phone;
    }
    if (input.source !== undefined) {
      updateFields.source = input.source;
    }
    if (input.status !== undefined) {
      updateFields.status = input.status;
    }
    if (input.notes !== undefined) {
      updateFields.notes = input.notes;
    }

    // Always update the updated_at timestamp
    updateFields.updated_at = new Date();

    // Update the lead
    const result = await db
      .update(leadsTable)
      .set(updateFields)
      .where(eq(leadsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Lead with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Lead update failed:', error);
    throw error;
  }
};