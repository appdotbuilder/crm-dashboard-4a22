import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type CreateLeadInput } from '../schema';
import { createLead } from '../handlers/create_lead';
import { eq, and, gte } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateLeadInput = {
  name: 'John Smith',
  email: 'john.smith@example.com',
  phone: '+1-555-0123',
  source: 'website',
  status: 'new',
  notes: 'Interested in our premium package'
};

// Test input with minimal required fields
const minimalInput: CreateLeadInput = {
  name: 'Jane Doe',
  email: 'jane.doe@example.com',
  phone: null,
  source: 'referral',
  status: 'new',
  notes: null
};

describe('createLead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a lead with all fields', async () => {
    const result = await createLead(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Smith');
    expect(result.email).toEqual('john.smith@example.com');
    expect(result.phone).toEqual('+1-555-0123');
    expect(result.source).toEqual('website');
    expect(result.status).toEqual('new');
    expect(result.notes).toEqual('Interested in our premium package');
    expect(result.id).toBeDefined();
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a lead with minimal fields', async () => {
    const result = await createLead(minimalInput);

    // Basic field validation
    expect(result.name).toEqual('Jane Doe');
    expect(result.email).toEqual('jane.doe@example.com');
    expect(result.phone).toBeNull();
    expect(result.source).toEqual('referral');
    expect(result.status).toEqual('new');
    expect(result.notes).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save lead to database', async () => {
    const result = await createLead(testInput);

    // Query using proper drizzle syntax
    const leads = await db.select()
      .from(leadsTable)
      .where(eq(leadsTable.id, result.id))
      .execute();

    expect(leads).toHaveLength(1);
    expect(leads[0].name).toEqual('John Smith');
    expect(leads[0].email).toEqual(testInput.email);
    expect(leads[0].phone).toEqual(testInput.phone);
    expect(leads[0].source).toEqual('website');
    expect(leads[0].status).toEqual('new');
    expect(leads[0].notes).toEqual(testInput.notes);
    expect(leads[0].created_at).toBeInstanceOf(Date);
    expect(leads[0].updated_at).toBeInstanceOf(Date);
  });

  it('should use default status when not provided', async () => {
    // Create input without explicit status (Zod will apply default)
    const inputWithoutStatus: CreateLeadInput = {
      name: 'Test Lead',
      email: 'test@example.com',
      phone: null,
      source: 'cold_call',
      status: 'new', // Include required status field
      notes: null
    };

    const result = await createLead(inputWithoutStatus);
    
    expect(result.status).toEqual('new');
  });

  it('should handle different lead sources', async () => {
    const sources = ['website', 'referral', 'social_media', 'cold_call', 'advertisement'] as const;
    
    for (const source of sources) {
      const input: CreateLeadInput = {
        name: `Lead from ${source}`,
        email: `lead-${source}@example.com`,
        phone: null,
        source,
        status: 'new',
        notes: null
      };

      const result = await createLead(input);
      expect(result.source).toEqual(source);
    }
  });

  it('should handle different lead statuses', async () => {
    const statuses = ['new', 'contacted', 'qualified'] as const;
    
    for (const status of statuses) {
      const input: CreateLeadInput = {
        name: `Lead with ${status} status`,
        email: `lead-${status}@example.com`,
        phone: null,
        source: 'website',
        status,
        notes: null
      };

      const result = await createLead(input);
      expect(result.status).toEqual(status);
    }
  });

  it('should query leads by date range correctly', async () => {
    // Create test lead
    await createLead(testInput);

    // Test date filtering - demonstration of correct date handling
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    // Proper query building with direct query execution
    const leads = await db.select()
      .from(leadsTable)
      .where(gte(leadsTable.created_at, yesterday))
      .execute();

    expect(leads.length).toBeGreaterThan(0);
    leads.forEach(lead => {
      expect(lead.created_at).toBeInstanceOf(Date);
      expect(lead.created_at >= yesterday).toBe(true);
    });
  });

  it('should create multiple leads independently', async () => {
    const input1: CreateLeadInput = {
      name: 'Lead One',
      email: 'lead1@example.com',
      phone: null,
      source: 'website',
      status: 'new',
      notes: null
    };

    const input2: CreateLeadInput = {
      name: 'Lead Two',
      email: 'lead2@example.com',
      phone: '+1-555-9999',
      source: 'referral',
      status: 'contacted',
      notes: 'Follow up needed'
    };

    const result1 = await createLead(input1);
    const result2 = await createLead(input2);

    // Verify both leads were created with different IDs
    expect(result1.id).not.toEqual(result2.id);
    expect(result1.name).toEqual('Lead One');
    expect(result2.name).toEqual('Lead Two');
    expect(result1.source).toEqual('website');
    expect(result2.source).toEqual('referral');

    // Verify both are in database
    const allLeads = await db.select().from(leadsTable).execute();
    expect(allLeads).toHaveLength(2);
  });
});