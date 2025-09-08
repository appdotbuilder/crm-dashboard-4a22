import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type IdParam, type CreateLeadInput } from '../schema';
import { deleteLead } from '../handlers/delete_lead';
import { eq } from 'drizzle-orm';

// Test input for creating a lead before deletion
const testLeadInput: CreateLeadInput = {
  name: 'Test Lead',
  email: 'test@example.com',
  phone: '+1234567890',
  source: 'website',
  status: 'new',
  notes: 'Test lead for deletion'
};

describe('deleteLead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing lead', async () => {
    // First create a lead to delete
    const createdLead = await db.insert(leadsTable)
      .values(testLeadInput)
      .returning()
      .execute();

    const leadId = createdLead[0].id;

    // Verify the lead exists before deletion
    const leadsBefore = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, leadId))
      .execute();

    expect(leadsBefore).toHaveLength(1);

    // Delete the lead
    const result = await deleteLead({ id: leadId });

    // Verify deletion was successful
    expect(result.success).toBe(true);

    // Verify the lead no longer exists in database
    const leadsAfter = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, leadId))
      .execute();

    expect(leadsAfter).toHaveLength(0);
  });

  it('should throw error when trying to delete non-existent lead', async () => {
    const nonExistentId = 99999;

    // Attempt to delete non-existent lead should throw an error
    await expect(deleteLead({ id: nonExistentId })).rejects.toThrow(/Lead not found/i);
  });

  it('should not affect other leads when deleting one lead', async () => {
    // Create two leads
    const lead1 = await db.insert(leadsTable)
      .values({
        ...testLeadInput,
        name: 'Lead 1',
        email: 'lead1@example.com'
      })
      .returning()
      .execute();

    const lead2 = await db.insert(leadsTable)
      .values({
        ...testLeadInput,
        name: 'Lead 2',
        email: 'lead2@example.com'
      })
      .returning()
      .execute();

    // Delete only the first lead
    const result = await deleteLead({ id: lead1[0].id });

    expect(result.success).toBe(true);

    // Verify first lead is deleted
    const deletedLead = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, lead1[0].id))
      .execute();

    expect(deletedLead).toHaveLength(0);

    // Verify second lead still exists
    const remainingLead = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, lead2[0].id))
      .execute();

    expect(remainingLead).toHaveLength(1);
    expect(remainingLead[0].name).toEqual('Lead 2');
    expect(remainingLead[0].email).toEqual('lead2@example.com');
  });
});