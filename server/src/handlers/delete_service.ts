import { db } from '../db';
import { servicesTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export const deleteService = async (id: number): Promise<boolean> => {
  try {
    // Soft delete by setting is_active to false
    const result = await db.update(servicesTable)
      .set({ 
        is_active: false,
        updated_at: new Date()
      })
      .where(eq(servicesTable.id, id))
      .returning()
      .execute();

    // Return true if a service was updated, false if no service found
    return result.length > 0;
  } catch (error) {
    console.error('Service deletion failed:', error);
    throw error;
  }
};