import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { leadsTable, tasksTable } from '../db/schema';
import { type IdParam } from '../schema';
import { getLeadTasks } from '../handlers/get_lead_tasks';
import { eq } from 'drizzle-orm';

describe('getLeadTasks', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return tasks for a specific lead', async () => {
    // Create a test lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead',
        email: 'test@example.com',
        source: 'website',
        status: 'new'
      })
      .returning()
      .execute();

    const leadId = leadResult[0].id;

    // Create tasks for this lead
    const testTasks = [
      {
        title: 'Follow up call',
        description: 'Call the lead about their inquiry',
        due_date: new Date('2024-12-31'),
        status: 'pending' as const,
        lead_id: leadId
      },
      {
        title: 'Send proposal',
        description: 'Send detailed proposal',
        due_date: null,
        status: 'in_progress' as const,
        lead_id: leadId
      }
    ];

    await db.insert(tasksTable)
      .values(testTasks)
      .execute();

    // Test the handler
    const input: IdParam = { id: leadId };
    const result = await getLeadTasks(input);

    expect(result).toHaveLength(2);
    
    // Verify task details
    const followUpTask = result.find(task => task.title === 'Follow up call');
    expect(followUpTask).toBeDefined();
    expect(followUpTask!.description).toEqual('Call the lead about their inquiry');
    expect(followUpTask!.status).toEqual('pending');
    expect(followUpTask!.lead_id).toEqual(leadId);
    expect(followUpTask!.customer_id).toBeNull();
    expect(followUpTask!.due_date).toBeInstanceOf(Date);
    expect(followUpTask!.created_at).toBeInstanceOf(Date);
    expect(followUpTask!.updated_at).toBeInstanceOf(Date);

    const proposalTask = result.find(task => task.title === 'Send proposal');
    expect(proposalTask).toBeDefined();
    expect(proposalTask!.description).toEqual('Send detailed proposal');
    expect(proposalTask!.status).toEqual('in_progress');
    expect(proposalTask!.lead_id).toEqual(leadId);
    expect(proposalTask!.due_date).toBeNull();
  });

  it('should return empty array for lead with no tasks', async () => {
    // Create a test lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Lead Without Tasks',
        email: 'notasks@example.com',
        source: 'referral',
        status: 'contacted'
      })
      .returning()
      .execute();

    const input: IdParam = { id: leadResult[0].id };
    const result = await getLeadTasks(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for non-existent lead', async () => {
    const input: IdParam = { id: 99999 };
    const result = await getLeadTasks(input);

    expect(result).toHaveLength(0);
  });

  it('should not return tasks from other leads', async () => {
    // Create two test leads
    const leadResults = await db.insert(leadsTable)
      .values([
        {
          name: 'Lead One',
          email: 'lead1@example.com',
          source: 'website',
          status: 'new'
        },
        {
          name: 'Lead Two',
          email: 'lead2@example.com',
          source: 'social_media',
          status: 'qualified'
        }
      ])
      .returning()
      .execute();

    const lead1Id = leadResults[0].id;
    const lead2Id = leadResults[1].id;

    // Create tasks for both leads
    await db.insert(tasksTable)
      .values([
        {
          title: 'Task for Lead 1',
          description: 'This belongs to lead 1',
          status: 'pending',
          lead_id: lead1Id
        },
        {
          title: 'Task for Lead 2',
          description: 'This belongs to lead 2',
          status: 'completed',
          lead_id: lead2Id
        }
      ])
      .execute();

    // Get tasks for lead 1 only
    const input: IdParam = { id: lead1Id };
    const result = await getLeadTasks(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Task for Lead 1');
    expect(result[0].description).toEqual('This belongs to lead 1');
    expect(result[0].lead_id).toEqual(lead1Id);
  });

  it('should handle tasks with various statuses and due dates', async () => {
    // Create a test lead
    const leadResult = await db.insert(leadsTable)
      .values({
        name: 'Test Lead with Various Tasks',
        email: 'various@example.com',
        source: 'cold_call',
        status: 'contacted'
      })
      .returning()
      .execute();

    const leadId = leadResult[0].id;

    // Create tasks with different statuses and due dates
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7);

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 3);

    await db.insert(tasksTable)
      .values([
        {
          title: 'Pending Task',
          status: 'pending',
          due_date: futureDate,
          lead_id: leadId
        },
        {
          title: 'In Progress Task',
          status: 'in_progress',
          due_date: pastDate,
          lead_id: leadId
        },
        {
          title: 'Completed Task',
          status: 'completed',
          due_date: null,
          lead_id: leadId
        }
      ])
      .execute();

    const input: IdParam = { id: leadId };
    const result = await getLeadTasks(input);

    expect(result).toHaveLength(3);

    // Verify different statuses are preserved
    const statuses = result.map(task => task.status);
    expect(statuses).toContain('pending');
    expect(statuses).toContain('in_progress');
    expect(statuses).toContain('completed');

    // Verify date handling
    const pendingTask = result.find(task => task.status === 'pending');
    expect(pendingTask!.due_date).toBeInstanceOf(Date);
    
    const completedTask = result.find(task => task.status === 'completed');
    expect(completedTask!.due_date).toBeNull();
  });
});