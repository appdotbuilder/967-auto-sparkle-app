import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type CreateServiceInput, type Service } from '../schema';

export const createService = async (input: CreateServiceInput): Promise<Service> => {
  try {
    // Insert service record
    const result = await db.insert(servicesTable)
      .values({
        name_ar: input.name_ar,
        name_en: input.name_en,
        description_ar: input.description_ar,
        description_en: input.description_en,
        base_price: input.base_price.toString(), // Convert number to string for numeric column
        solo_price: input.solo_price.toString(), // Convert number to string for numeric column
        team_price: input.team_price.toString(), // Convert number to string for numeric column
        estimated_duration: input.estimated_duration,
        is_active: input.is_active ?? true,
        display_order: input.display_order ?? 0,
        image_url: input.image_url ?? null
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const service = result[0];
    return {
      ...service,
      base_price: parseFloat(service.base_price), // Convert string back to number
      solo_price: parseFloat(service.solo_price), // Convert string back to number
      team_price: parseFloat(service.team_price) // Convert string back to number
    };
  } catch (error) {
    console.error('Service creation failed:', error);
    throw error;
  }
};