import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type Service } from '../schema';
import { asc, eq } from 'drizzle-orm';

export const getServices = async (): Promise<Service[]> => {
  try {
    // Fetch all services ordered by display_order for admin management
    const results = await db.select()
      .from(servicesTable)
      .orderBy(asc(servicesTable.display_order))
      .execute();

    // Convert numeric fields from string to number
    return results.map(service => ({
      ...service,
      base_price: parseFloat(service.base_price),
      solo_price: parseFloat(service.solo_price),
      team_price: parseFloat(service.team_price)
    }));
  } catch (error) {
    console.error('Failed to fetch services:', error);
    throw error;
  }
};

export const getActiveServices = async (): Promise<Service[]> => {
  try {
    // Fetch only active services ordered by display_order for customer booking
    const results = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.is_active, true))
      .orderBy(asc(servicesTable.display_order))
      .execute();

    // Convert numeric fields from string to number
    return results.map(service => ({
      ...service,
      base_price: parseFloat(service.base_price),
      solo_price: parseFloat(service.solo_price),
      team_price: parseFloat(service.team_price)
    }));
  } catch (error) {
    console.error('Failed to fetch active services:', error);
    throw error;
  }
};