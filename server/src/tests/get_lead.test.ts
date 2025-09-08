import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type IdParam, type CreateLeadInput } from '../schema';
import { getLead } from '../handlers/get_lead';

// Test data
const testLeadInput: CreateLeadInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1-555-0123',
  source: 'website',
  status: 'new',
  notes: 'Interested in our premium package'
};

describe('getLead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return a lead when it exists', async () => {
    // Create a test lead
    const insertResult = await db.insert(leadsTable)
      .values({
        name: testLeadInput.name,
        email: testLeadInput.email,
        phone: testLeadInput.phone,
        source: testLeadInput.source,
        status: testLeadInput.status,
        notes: testLeadInput.notes
      })
      .returning()
      .execute();

    const createdLead = insertResult[0];
    const input: IdParam = { id: createdLead.id };

    // Test the handler
    const result = await getLead(input);

    // Verify the result
    expect(result).not.toBeNull();
    expect(result!.id).toBe(createdLead.id);
    expect(result!.name).toBe('John Doe');
    expect(result!.email).toBe('john.doe@example.com');
    expect(result!.phone).toBe('+1-555-0123');
    expect(result!.source).toBe('website');
    expect(result!.status).toBe('new');
    expect(result!.notes).toBe('Interested in our premium package');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when lead does not exist', async () => {
    const input: IdParam = { id: 999 };

    const result = await getLead(input);

    expect(result).toBeNull();
  });

  it('should handle leads with null phone and notes', async () => {
    // Create a lead with minimal data
    const minimalLeadInput = {
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      phone: null,
      source: 'referral' as const,
      status: 'contacted' as const,
      notes: null
    };

    const insertResult = await db.insert(leadsTable)
      .values(minimalLeadInput)
      .returning()
      .execute();

    const createdLead = insertResult[0];
    const input: IdParam = { id: createdLead.id };

    const result = await getLead(input);

    expect(result).not.toBeNull();
    expect(result!.name).toBe('Jane Smith');
    expect(result!.email).toBe('jane.smith@example.com');
    expect(result!.phone).toBeNull();
    expect(result!.source).toBe('referral');
    expect(result!.status).toBe('contacted');
    expect(result!.notes).toBeNull();
  });

  it('should return the correct lead when multiple leads exist', async () => {
    // Create multiple leads
    const lead1 = await db.insert(leadsTable)
      .values({
        name: 'Lead One',
        email: 'lead1@example.com',
        phone: null,
        source: 'website',
        status: 'new',
        notes: null
      })
      .returning()
      .execute();

    const lead2 = await db.insert(leadsTable)
      .values({
        name: 'Lead Two',
        email: 'lead2@example.com',
        phone: '+1-555-9999',
        source: 'social_media',
        status: 'qualified',
        notes: 'High priority lead'
      })
      .returning()
      .execute();

    // Query for the second lead
    const input: IdParam = { id: lead2[0].id };
    const result = await getLead(input);

    // Verify we get the correct lead
    expect(result).not.toBeNull();
    expect(result!.id).toBe(lead2[0].id);
    expect(result!.name).toBe('Lead Two');
    expect(result!.email).toBe('lead2@example.com');
    expect(result!.source).toBe('social_media');
    expect(result!.status).toBe('qualified');
    expect(result!.notes).toBe('High priority lead');
  });

  it('should handle all lead sources and statuses correctly', async () => {
    // Test lead with different enum values
    const leadData = {
      name: 'Test Lead',
      email: 'test@example.com',
      phone: '+1-555-TEST',
      source: 'cold_call' as const,
      status: 'qualified' as const,
      notes: 'Follow up needed'
    };

    const insertResult = await db.insert(leadsTable)
      .values(leadData)
      .returning()
      .execute();

    const input: IdParam = { id: insertResult[0].id };
    const result = await getLead(input);

    expect(result).not.toBeNull();
    expect(result!.source).toBe('cold_call');
    expect(result!.status).toBe('qualified');
  });
});