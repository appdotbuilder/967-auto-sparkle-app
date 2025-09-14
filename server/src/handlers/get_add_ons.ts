import { db } from '../db';
import { addOnsTable } from '../db/schema';
import { type AddOn } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getAddOns = async (): Promise<AddOn[]> => {
  try {
    // Fetch all add-ons ordered by display_order for admin management
    const results = await db.select()
      .from(addOnsTable)
      .orderBy(asc(addOnsTable.display_order))
      .execute();

    // Convert numeric fields from strings to numbers
    return results.map(addOn => ({
      ...addOn,
      price: parseFloat(addOn.price)
    }));
  } catch (error) {
    console.error('Failed to get add-ons:', error);
    throw error;
  }
};

export const getActiveAddOns = async (): Promise<AddOn[]> => {
  try {
    // Fetch only active add-ons ordered by display_order for customer display
    const results = await db.select()
      .from(addOnsTable)
      .where(eq(addOnsTable.is_active, true))
      .orderBy(asc(addOnsTable.display_order))
      .execute();

    // Convert numeric fields from strings to numbers
    return results.map(addOn => ({
      ...addOn,
      price: parseFloat(addOn.price)
    }));
  } catch (error) {
    console.error('Failed to get active add-ons:', error);
    throw error;
  }
};