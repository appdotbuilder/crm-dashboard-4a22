import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type IdParam } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteTask = async (input: IdParam): Promise<{ success: boolean }> => {
  try {
    // Delete the task by ID
    const result = await db.delete(tasksTable)
      .where(eq(tasksTable.id, input.id))
      .returning({ id: tasksTable.id })
      .execute();

    // Check if any row was actually deleted
    if (result.length === 0) {
      throw new Error(`Task with id ${input.id} not found`);
    }

    return { success: true };
  } catch (error) {
    console.error('Task deletion failed:', error);
    throw error;
  }
};