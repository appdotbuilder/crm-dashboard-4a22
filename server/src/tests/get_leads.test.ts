import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable } from '../db/schema';
import { type CreateLeadInput } from '../schema';
import { getLeads } from '../handlers/get_leads';

// Test lead data
const testLeadData: CreateLeadInput[] = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    phone: '555-0123',
    source: 'website',
    status: 'new',
    notes: 'Interested in our services'
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    phone: null,
    source: 'referral',
    status: 'contacted',
    notes: null
  },
  {
    name: 'Bob Johnson',
    email: 'bob@example.com',
    phone: '555-0456',
    source: 'social_media',
    status: 'qualified',
    notes: 'High priority lead'
  }
];

describe('getLeads', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no leads exist', async () => {
    const result = await getLeads();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all leads when leads exist', async () => {
    // Insert test leads
    await db.insert(leadsTable)
      .values(testLeadData)
      .execute();

    const result = await getLeads();

    expect(result).toHaveLength(3);
    expect(Array.isArray(result)).toBe(true);

    // Check that all expected leads are returned
    const leadNames = result.map(lead => lead.name);
    expect(leadNames).toContain('John Doe');
    expect(leadNames).toContain('Jane Smith');
    expect(leadNames).toContain('Bob Johnson');
  });

  it('should return leads with all required fields', async () => {
    // Insert a single test lead
    await db.insert(leadsTable)
      .values([testLeadData[0]])
      .execute();

    const result = await getLeads();

    expect(result).toHaveLength(1);
    const lead = result[0];

    // Verify all required fields are present
    expect(lead.id).toBeDefined();
    expect(typeof lead.id).toBe('number');
    expect(lead.name).toBe('John Doe');
    expect(lead.email).toBe('john@example.com');
    expect(lead.phone).toBe('555-0123');
    expect(lead.source).toBe('website');
    expect(lead.status).toBe('new');
    expect(lead.notes).toBe('Interested in our services');
    expect(lead.created_at).toBeInstanceOf(Date);
    expect(lead.updated_at).toBeInstanceOf(Date);
  });

  it('should handle leads with null values correctly', async () => {
    // Insert a lead with null values
    await db.insert(leadsTable)
      .values([testLeadData[1]])
      .execute();

    const result = await getLeads();

    expect(result).toHaveLength(1);
    const lead = result[0];

    expect(lead.name).toBe('Jane Smith');
    expect(lead.email).toBe('jane@example.com');
    expect(lead.phone).toBeNull();
    expect(lead.source).toBe('referral');
    expect(lead.status).toBe('contacted');
    expect(lead.notes).toBeNull();
  });

  it('should return leads in database insertion order', async () => {
    // Insert leads one by one to ensure order
    for (const leadData of testLeadData) {
      await db.insert(leadsTable)
        .values([leadData])
        .execute();
    }

    const result = await getLeads();

    expect(result).toHaveLength(3);
    
    // Verify order matches insertion order (by id sequence)
    expect(result[0].name).toBe('John Doe');
    expect(result[1].name).toBe('Jane Smith');
    expect(result[2].name).toBe('Bob Johnson');
    
    // Verify IDs are sequential
    expect(result[0].id).toBe(1);
    expect(result[1].id).toBe(2);
    expect(result[2].id).toBe(3);
  });

  it('should return leads with different statuses and sources', async () => {
    // Insert all test leads
    await db.insert(leadsTable)
      .values(testLeadData)
      .execute();

    const result = await getLeads();

    // Group by status
    const statusCounts = result.reduce((acc, lead) => {
      acc[lead.status] = (acc[lead.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    expect(statusCounts['new']).toBe(1);
    expect(statusCounts['contacted']).toBe(1);
    expect(statusCounts['qualified']).toBe(1);

    // Group by source
    const sourceCounts = result.reduce((acc, lead) => {
      acc[lead.source] = (acc[lead.source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    expect(sourceCounts['website']).toBe(1);
    expect(sourceCounts['referral']).toBe(1);
    expect(sourceCounts['social_media']).toBe(1);
  });
});