import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { deleteService } from '../handlers/delete_service';
import { eq } from 'drizzle-orm';

// Test service data
const testService = {
  name_ar: 'غسيل داخلي وخارجي',
  name_en: 'Interior & Exterior Wash',
  description_ar: 'خدمة غسيل شاملة للسيارة',
  description_en: 'Complete car wash service',
  base_price: '49.99',
  solo_price: '39.99',
  team_price: '59.99',
  estimated_duration: 60,
  is_active: true,
  display_order: 1,
  image_url: 'https://example.com/service.jpg'
};

describe('deleteService', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should soft delete an active service', async () => {
    // Create a test service
    const created = await db.insert(servicesTable)
      .values(testService)
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Verify service is initially active
    expect(created[0].is_active).toBe(true);

    // Delete the service
    const result = await deleteService(serviceId);

    // Should return true for successful deletion
    expect(result).toBe(true);

    // Verify service is marked as inactive
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(services).toHaveLength(1);
    expect(services[0].is_active).toBe(false);
    expect(services[0].updated_at).toBeInstanceOf(Date);
    
    // Verify other fields remain unchanged
    expect(services[0].name_ar).toEqual(testService.name_ar);
    expect(services[0].name_en).toEqual(testService.name_en);
    expect(services[0].base_price).toEqual(testService.base_price);
  });

  it('should return false when service does not exist', async () => {
    // Try to delete non-existent service
    const result = await deleteService(99999);

    // Should return false for non-existent service
    expect(result).toBe(false);
  });

  it('should soft delete an already inactive service', async () => {
    // Create an inactive service
    const inactiveService = { ...testService, is_active: false };
    const created = await db.insert(servicesTable)
      .values(inactiveService)
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Verify service is initially inactive
    expect(created[0].is_active).toBe(false);

    // Delete the inactive service
    const result = await deleteService(serviceId);

    // Should still return true as the operation succeeded
    expect(result).toBe(true);

    // Verify service remains inactive
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(services).toHaveLength(1);
    expect(services[0].is_active).toBe(false);
    expect(services[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update the updated_at timestamp', async () => {
    // Create a test service
    const created = await db.insert(servicesTable)
      .values(testService)
      .returning()
      .execute();

    const serviceId = created[0].id;
    const originalUpdatedAt = created[0].updated_at;

    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    // Delete the service
    await deleteService(serviceId);

    // Verify updated_at was changed
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(services[0].updated_at > originalUpdatedAt).toBe(true);
  });

  it('should preserve service data for existing bookings', async () => {
    // Create a test service
    const created = await db.insert(servicesTable)
      .values(testService)
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Delete the service
    await deleteService(serviceId);

    // Verify service record still exists in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(services).toHaveLength(1);
    
    // All data should be preserved except is_active
    const service = services[0];
    expect(service.name_ar).toEqual(testService.name_ar);
    expect(service.name_en).toEqual(testService.name_en);
    expect(service.description_ar).toEqual(testService.description_ar);
    expect(service.description_en).toEqual(testService.description_en);
    expect(service.base_price).toEqual(testService.base_price);
    expect(service.solo_price).toEqual(testService.solo_price);
    expect(service.team_price).toEqual(testService.team_price);
    expect(service.estimated_duration).toEqual(testService.estimated_duration);
    expect(service.display_order).toEqual(testService.display_order);
    expect(service.image_url).toEqual(testService.image_url);
    expect(service.is_active).toBe(false); // Only this should change
  });
});