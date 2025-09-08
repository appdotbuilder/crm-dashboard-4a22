import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type IdParam, type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const getLeadTasks = async (input: IdParam): Promise<Task[]> => {
  try {
    const results = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.lead_id, input.id))
      .execute();

    return results.map(task => ({
      ...task,
      // Convert timestamp fields to Date objects for consistency with schema
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at),
      due_date: task.due_date ? new Date(task.due_date) : null
    }));
  } catch (error) {
    console.error('Get lead tasks failed:', error);
    throw error;
  }
};