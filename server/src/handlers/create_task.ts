import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type CreateTaskInput, type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const createTask = async (input: CreateTaskInput): Promise<Task> => {
  try {
    // Verify that the referenced customer or lead exists
    if (input.customer_id) {
      const customer = await db.select()
        .from(customersTable)
        .where(eq(customersTable.id, input.customer_id))
        .execute();
      
      if (customer.length === 0) {
        throw new Error(`Customer with id ${input.customer_id} does not exist`);
      }
    }

    if (input.lead_id) {
      const lead = await db.select()
        .from(leadsTable)
        .where(eq(leadsTable.id, input.lead_id))
        .execute();
      
      if (lead.length === 0) {
        throw new Error(`Lead with id ${input.lead_id} does not exist`);
      }
    }

    // Insert task record
    const result = await db.insert(tasksTable)
      .values({
        title: input.title,
        description: input.description,
        due_date: input.due_date,
        status: input.status,
        customer_id: input.customer_id,
        lead_id: input.lead_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Task creation failed:', error);
    throw error;
  }
};