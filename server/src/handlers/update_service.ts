import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type UpdateServiceInput, type Service } from '../schema';
import { eq } from 'drizzle-orm';

export const updateService = async (input: UpdateServiceInput): Promise<Service> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.name_ar !== undefined) updateData['name_ar'] = input.name_ar;
    if (input.name_en !== undefined) updateData['name_en'] = input.name_en;
    if (input.description_ar !== undefined) updateData['description_ar'] = input.description_ar;
    if (input.description_en !== undefined) updateData['description_en'] = input.description_en;
    if (input.base_price !== undefined) updateData['base_price'] = input.base_price.toString();
    if (input.solo_price !== undefined) updateData['solo_price'] = input.solo_price.toString();
    if (input.team_price !== undefined) updateData['team_price'] = input.team_price.toString();
    if (input.estimated_duration !== undefined) updateData['estimated_duration'] = input.estimated_duration;
    if (input.is_active !== undefined) updateData['is_active'] = input.is_active;
    if (input.display_order !== undefined) updateData['display_order'] = input.display_order;
    if (input.image_url !== undefined) updateData['image_url'] = input.image_url;

    // Always update the updated_at timestamp
    updateData['updated_at'] = new Date();

    // Update service record
    const result = await db.update(servicesTable)
      .set(updateData)
      .where(eq(servicesTable.id, input.id))
      .returning()
      .execute();

    // Check if service was found and updated
    if (result.length === 0) {
      throw new Error(`Service with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const service = result[0];
    return {
      ...service,
      base_price: parseFloat(service.base_price),
      solo_price: parseFloat(service.solo_price),
      team_price: parseFloat(service.team_price)
    };
  } catch (error) {
    console.error('Service update failed:', error);
    throw error;
  }
};