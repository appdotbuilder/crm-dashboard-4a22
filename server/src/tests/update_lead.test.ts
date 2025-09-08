import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type UpdateLeadInput } from '../schema';
import { updateLead } from '../handlers/update_lead';
import { eq } from 'drizzle-orm';

describe('updateLead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a lead with all fields', async () => {
    // First, create a lead to update
    const initialLead = await db
      .insert(leadsTable)
      .values({
        name: 'Initial Lead',
        email: 'initial@example.com',
        phone: '555-1234',
        source: 'website',
        status: 'new',
        notes: 'Initial notes'
      })
      .returning()
      .execute();

    const leadId = initialLead[0].id;

    // Update all fields
    const updateInput: UpdateLeadInput = {
      id: leadId,
      name: 'Updated Lead Name',
      email: 'updated@example.com',
      phone: '555-5678',
      source: 'referral',
      status: 'qualified',
      notes: 'Updated notes'
    };

    const result = await updateLead(updateInput);

    // Verify the result
    expect(result.id).toEqual(leadId);
    expect(result.name).toEqual('Updated Lead Name');
    expect(result.email).toEqual('updated@example.com');
    expect(result.phone).toEqual('555-5678');
    expect(result.source).toEqual('referral');
    expect(result.status).toEqual('qualified');
    expect(result.notes).toEqual('Updated notes');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > result.created_at).toBe(true);
  });

  it('should update only specified fields', async () => {
    // Create initial lead
    const initialLead = await db
      .insert(leadsTable)
      .values({
        name: 'Original Name',
        email: 'original@example.com',
        phone: '555-0000',
        source: 'website',
        status: 'new',
        notes: 'Original notes'
      })
      .returning()
      .execute();

    const leadId = initialLead[0].id;

    // Update only name and status
    const updateInput: UpdateLeadInput = {
      id: leadId,
      name: 'Partially Updated Name',
      status: 'contacted'
    };

    const result = await updateLead(updateInput);

    // Verify updated fields changed
    expect(result.name).toEqual('Partially Updated Name');
    expect(result.status).toEqual('contacted');

    // Verify unchanged fields remain the same
    expect(result.email).toEqual('original@example.com');
    expect(result.phone).toEqual('555-0000');
    expect(result.source).toEqual('website');
    expect(result.notes).toEqual('Original notes');
    expect(result.updated_at > result.created_at).toBe(true);
  });

  it('should update nullable fields to null', async () => {
    // Create lead with non-null values
    const initialLead = await db
      .insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'test@example.com',
        phone: '555-1111',
        source: 'social_media',
        status: 'new',
        notes: 'Some notes'
      })
      .returning()
      .execute();

    const leadId = initialLead[0].id;

    // Update nullable fields to null
    const updateInput: UpdateLeadInput = {
      id: leadId,
      phone: null,
      notes: null
    };

    const result = await updateLead(updateInput);

    expect(result.phone).toBeNull();
    expect(result.notes).toBeNull();
    // Other fields should remain unchanged
    expect(result.name).toEqual('Test Lead');
    expect(result.email).toEqual('test@example.com');
    expect(result.source).toEqual('social_media');
    expect(result.status).toEqual('new');
  });

  it('should persist changes in the database', async () => {
    // Create initial lead
    const initialLead = await db
      .insert(leadsTable)
      .values({
        name: 'DB Test Lead',
        email: 'dbtest@example.com',
        phone: null,
        source: 'cold_call',
        status: 'new',
        notes: null
      })
      .returning()
      .execute();

    const leadId = initialLead[0].id;

    // Update the lead
    await updateLead({
      id: leadId,
      name: 'Updated DB Test Lead',
      status: 'qualified',
      phone: '555-9999'
    });

    // Verify the changes were persisted in the database
    const dbLead = await db
      .select()
      .from(leadsTable)
      .where(eq(leadsTable.id, leadId))
      .execute();

    expect(dbLead).toHaveLength(1);
    expect(dbLead[0].name).toEqual('Updated DB Test Lead');
    expect(dbLead[0].status).toEqual('qualified');
    expect(dbLead[0].phone).toEqual('555-9999');
    expect(dbLead[0].email).toEqual('dbtest@example.com'); // Unchanged
    expect(dbLead[0].source).toEqual('cold_call'); // Unchanged
    expect(dbLead[0].updated_at).toBeInstanceOf(Date);
    expect(dbLead[0].updated_at > dbLead[0].created_at).toBe(true);
  });

  it('should throw error when lead does not exist', async () => {
    const updateInput: UpdateLeadInput = {
      id: 99999, // Non-existent ID
      name: 'Non-existent Lead'
    };

    expect(updateLead(updateInput)).rejects.toThrow(/Lead with id 99999 not found/i);
  });

  it('should handle enum values correctly', async () => {
    // Create lead
    const initialLead = await db
      .insert(leadsTable)
      .values({
        name: 'Enum Test Lead',
        email: 'enum@example.com',
        source: 'website',
        status: 'new'
      })
      .returning()
      .execute();

    const leadId = initialLead[0].id;

    // Test all valid source enum values
    const sources = ['website', 'referral', 'social_media', 'cold_call', 'advertisement'] as const;
    for (const source of sources) {
      await updateLead({
        id: leadId,
        source: source
      });

      const updatedLead = await db
        .select()
        .from(leadsTable)
        .where(eq(leadsTable.id, leadId))
        .execute();

      expect(updatedLead[0].source).toEqual(source);
    }

    // Test all valid status enum values
    const statuses = ['new', 'contacted', 'qualified'] as const;
    for (const status of statuses) {
      await updateLead({
        id: leadId,
        status: status
      });

      const updatedLead = await db
        .select()
        .from(leadsTable)
        .where(eq(leadsTable.id, leadId))
        .execute();

      expect(updatedLead[0].status).toEqual(status);
    }
  });
});