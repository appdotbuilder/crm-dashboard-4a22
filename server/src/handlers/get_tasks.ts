import { db } from '../db';
import { tasksTable, customersTable, leadsTable } from '../db/schema';
import { type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const getTasks = async (): Promise<Task[]> => {
  try {
    // Fetch all tasks with joined customer and lead data
    const results = await db.select()
      .from(tasksTable)
      .leftJoin(customersTable, eq(tasksTable.customer_id, customersTable.id))
      .leftJoin(leadsTable, eq(tasksTable.lead_id, leadsTable.id))
      .execute();

    // Map results to Task schema format
    return results.map(result => ({
      id: result.tasks.id,
      title: result.tasks.title,
      description: result.tasks.description,
      due_date: result.tasks.due_date,
      status: result.tasks.status,
      customer_id: result.tasks.customer_id,
      lead_id: result.tasks.lead_id,
      created_at: result.tasks.created_at,
      updated_at: result.tasks.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch tasks:', error);
    throw error;
  }
};