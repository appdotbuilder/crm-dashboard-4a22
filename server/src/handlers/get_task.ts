import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type IdParam, type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const getTask = async (input: IdParam): Promise<Task | null> => {
  try {
    // Query for the task by ID
    const result = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, input.id))
      .execute();

    // Return null if no task found
    if (result.length === 0) {
      return null;
    }

    // Return the task (no numeric conversions needed for this schema)
    return result[0];
  } catch (error) {
    console.error('Get task failed:', error);
    throw error;
  }
};