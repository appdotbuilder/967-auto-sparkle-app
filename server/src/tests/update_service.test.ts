import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type UpdateServiceInput, type CreateServiceInput } from '../schema';
import { updateService } from '../handlers/update_service';
import { eq } from 'drizzle-orm';

// Helper function to create a test service
const createTestService = async (overrides: Partial<CreateServiceInput> = {}) => {
  const serviceData = {
    name_ar: 'غسيل سيارة',
    name_en: 'Car Wash',
    description_ar: 'غسيل سيارة شامل',
    description_en: 'Complete car wash',
    base_price: 50.00,
    solo_price: 75.00,
    team_price: 100.00,
    estimated_duration: 60,
    is_active: true,
    display_order: 1,
    image_url: 'https://example.com/image.jpg',
    ...overrides
  };

  const result = await db.insert(servicesTable)
    .values({
      ...serviceData,
      base_price: serviceData.base_price.toString(),
      solo_price: serviceData.solo_price.toString(),
      team_price: serviceData.team_price.toString()
    })
    .returning()
    .execute();

  return result[0];
};

describe('updateService', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all service fields', async () => {
    // Create initial service
    const service = await createTestService();

    // Update input with all fields
    const updateInput: UpdateServiceInput = {
      id: service.id,
      name_ar: 'غسيل سيارة محدث',
      name_en: 'Updated Car Wash',
      description_ar: 'وصف محدث',
      description_en: 'Updated description',
      base_price: 60.00,
      solo_price: 85.00,
      team_price: 110.00,
      estimated_duration: 90,
      is_active: false,
      display_order: 5,
      image_url: 'https://example.com/new-image.jpg'
    };

    const result = await updateService(updateInput);

    // Verify all fields were updated
    expect(result.id).toEqual(service.id);
    expect(result.name_ar).toEqual('غسيل سيارة محدث');
    expect(result.name_en).toEqual('Updated Car Wash');
    expect(result.description_ar).toEqual('وصف محدث');
    expect(result.description_en).toEqual('Updated description');
    expect(result.base_price).toEqual(60.00);
    expect(result.solo_price).toEqual(85.00);
    expect(result.team_price).toEqual(110.00);
    expect(result.estimated_duration).toEqual(90);
    expect(result.is_active).toEqual(false);
    expect(result.display_order).toEqual(5);
    expect(result.image_url).toEqual('https://example.com/new-image.jpg');
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify numeric types are correct
    expect(typeof result.base_price).toBe('number');
    expect(typeof result.solo_price).toBe('number');
    expect(typeof result.team_price).toBe('number');
  });

  it('should update only provided fields', async () => {
    // Create initial service
    const service = await createTestService();

    // Update only name and price
    const updateInput: UpdateServiceInput = {
      id: service.id,
      name_en: 'Partially Updated Car Wash',
      base_price: 55.00
    };

    const result = await updateService(updateInput);

    // Verify only specified fields were updated
    expect(result.name_en).toEqual('Partially Updated Car Wash');
    expect(result.base_price).toEqual(55.00);
    
    // Verify other fields remained unchanged
    expect(result.name_ar).toEqual('غسيل سيارة');
    expect(result.description_ar).toEqual('غسيل سيارة شامل');
    expect(result.description_en).toEqual('Complete car wash');
    expect(result.solo_price).toEqual(75.00);
    expect(result.team_price).toEqual(100.00);
    expect(result.estimated_duration).toEqual(60);
    expect(result.is_active).toEqual(true);
    expect(result.display_order).toEqual(1);
    expect(result.image_url).toEqual('https://example.com/image.jpg');
  });

  it('should update image_url to null', async () => {
    // Create service with image
    const service = await createTestService({
      image_url: 'https://example.com/original.jpg'
    });

    // Update image_url to null
    const updateInput: UpdateServiceInput = {
      id: service.id,
      image_url: null
    };

    const result = await updateService(updateInput);

    expect(result.image_url).toBeNull();
  });

  it('should update pricing fields with decimal values', async () => {
    // Create initial service
    const service = await createTestService();

    // Update with decimal prices
    const updateInput: UpdateServiceInput = {
      id: service.id,
      base_price: 49.99,
      solo_price: 74.50,
      team_price: 99.25
    };

    const result = await updateService(updateInput);

    expect(result.base_price).toEqual(49.99);
    expect(result.solo_price).toEqual(74.50);
    expect(result.team_price).toEqual(99.25);
    
    // Verify types are numbers
    expect(typeof result.base_price).toBe('number');
    expect(typeof result.solo_price).toBe('number');
    expect(typeof result.team_price).toBe('number');
  });

  it('should update boolean fields correctly', async () => {
    // Create active service
    const service = await createTestService({ is_active: true });

    // Deactivate service
    const updateInput: UpdateServiceInput = {
      id: service.id,
      is_active: false
    };

    const result = await updateService(updateInput);

    expect(result.is_active).toEqual(false);
    expect(typeof result.is_active).toBe('boolean');
  });

  it('should persist updates to database', async () => {
    // Create initial service
    const service = await createTestService();

    // Update service
    const updateInput: UpdateServiceInput = {
      id: service.id,
      name_en: 'Database Updated Service',
      base_price: 65.00
    };

    await updateService(updateInput);

    // Query database directly to verify persistence
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, service.id))
      .execute();

    expect(services).toHaveLength(1);
    const persistedService = services[0];
    expect(persistedService.name_en).toEqual('Database Updated Service');
    expect(parseFloat(persistedService.base_price)).toEqual(65.00);
    expect(persistedService.updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent service', async () => {
    const updateInput: UpdateServiceInput = {
      id: 999999, // Non-existent ID
      name_en: 'Non-existent Service'
    };

    await expect(updateService(updateInput)).rejects.toThrow(/Service with id 999999 not found/i);
  });

  it('should always update the updated_at timestamp', async () => {
    // Create initial service
    const service = await createTestService();
    const originalUpdatedAt = service.updated_at;

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    // Update with minimal change
    const updateInput: UpdateServiceInput = {
      id: service.id,
      display_order: 2
    };

    const result = await updateService(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should handle empty update gracefully', async () => {
    // Create initial service
    const service = await createTestService();

    // Update with only ID (no actual changes except updated_at)
    const updateInput: UpdateServiceInput = {
      id: service.id
    };

    const result = await updateService(updateInput);

    // All original values should remain the same except updated_at
    expect(result.name_ar).toEqual('غسيل سيارة');
    expect(result.name_en).toEqual('Car Wash');
    expect(result.base_price).toEqual(50.00);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(service.updated_at.getTime());
  });
});