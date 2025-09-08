import { db } from '../db';
import { tasksTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type IdParam, type Task } from '../schema';

export const getCustomerTasks = async (input: IdParam): Promise<Task[]> => {
  try {
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.customer_id, input.id))
      .execute();

    return tasks.map(task => ({
      ...task,
      // Dates are already properly handled by Drizzle ORM for timestamp columns
      // No numeric conversions needed as no numeric columns in tasks table
    }));
  } catch (error) {
    console.error('Failed to get customer tasks:', error);
    throw error;
  }
};