import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { getServices, getActiveServices } from '../handlers/get_services';
import { eq } from 'drizzle-orm';

// Test service data
const testService1 = {
  name_ar: 'غسيل سيارة أساسي',
  name_en: 'Basic Car Wash',
  description_ar: 'خدمة غسيل السيارة الأساسية',
  description_en: 'Basic car washing service',
  base_price: '25.50',
  solo_price: '30.00',
  team_price: '45.00',
  estimated_duration: 60,
  is_active: true,
  display_order: 1,
  image_url: 'https://example.com/basic.jpg'
};

const testService2 = {
  name_ar: 'غسيل سيارة متقدم',
  name_en: 'Premium Car Wash',
  description_ar: 'خدمة غسيل السيارة المتقدمة',
  description_en: 'Premium car washing service',
  base_price: '45.75',
  solo_price: '55.25',
  team_price: '80.00',
  estimated_duration: 90,
  is_active: true,
  display_order: 2,
  image_url: 'https://example.com/premium.jpg'
};

const inactiveService = {
  name_ar: 'خدمة معطلة',
  name_en: 'Inactive Service',
  description_ar: 'خدمة غير نشطة للاختبار',
  description_en: 'Inactive service for testing',
  base_price: '15.00',
  solo_price: '20.00',
  team_price: '30.00',
  estimated_duration: 45,
  is_active: false,
  display_order: 3,
  image_url: null
};

describe('getServices', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all services ordered by display_order', async () => {
    // Create test services in mixed order
    await db.insert(servicesTable)
      .values([testService2, inactiveService, testService1])
      .execute();

    const result = await getServices();

    expect(result).toHaveLength(3);
    
    // Should be ordered by display_order
    expect(result[0].name_en).toEqual('Basic Car Wash');
    expect(result[1].name_en).toEqual('Premium Car Wash');
    expect(result[2].name_en).toEqual('Inactive Service');
    
    // Should include both active and inactive services
    expect(result[0].is_active).toBe(true);
    expect(result[1].is_active).toBe(true);
    expect(result[2].is_active).toBe(false);
  });

  it('should convert numeric fields correctly', async () => {
    await db.insert(servicesTable)
      .values(testService1)
      .execute();

    const result = await getServices();

    expect(result).toHaveLength(1);
    const service = result[0];
    
    // Verify all numeric fields are converted to numbers
    expect(typeof service.base_price).toBe('number');
    expect(typeof service.solo_price).toBe('number');
    expect(typeof service.team_price).toBe('number');
    
    expect(service.base_price).toEqual(25.5);
    expect(service.solo_price).toEqual(30.0);
    expect(service.team_price).toEqual(45.0);
  });

  it('should include all required fields', async () => {
    await db.insert(servicesTable)
      .values(testService1)
      .execute();

    const result = await getServices();
    const service = result[0];

    expect(service.id).toBeDefined();
    expect(service.name_ar).toEqual('غسيل سيارة أساسي');
    expect(service.name_en).toEqual('Basic Car Wash');
    expect(service.description_ar).toEqual('خدمة غسيل السيارة الأساسية');
    expect(service.description_en).toEqual('Basic car washing service');
    expect(service.estimated_duration).toEqual(60);
    expect(service.is_active).toBe(true);
    expect(service.display_order).toEqual(1);
    expect(service.image_url).toEqual('https://example.com/basic.jpg');
    expect(service.created_at).toBeInstanceOf(Date);
    expect(service.updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no services exist', async () => {
    const result = await getServices();
    
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle services with null image_url', async () => {
    await db.insert(servicesTable)
      .values(inactiveService)
      .execute();

    const result = await getServices();
    
    expect(result).toHaveLength(1);
    expect(result[0].image_url).toBeNull();
  });
});

describe('getActiveServices', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return only active services ordered by display_order', async () => {
    // Create mix of active and inactive services
    await db.insert(servicesTable)
      .values([testService2, inactiveService, testService1])
      .execute();

    const result = await getActiveServices();

    expect(result).toHaveLength(2);
    
    // Should only include active services, ordered by display_order
    expect(result[0].name_en).toEqual('Basic Car Wash');
    expect(result[1].name_en).toEqual('Premium Car Wash');
    
    // All returned services should be active
    result.forEach(service => {
      expect(service.is_active).toBe(true);
    });
  });

  it('should convert numeric fields correctly for active services', async () => {
    await db.insert(servicesTable)
      .values([testService1, inactiveService])
      .execute();

    const result = await getActiveServices();

    expect(result).toHaveLength(1);
    const service = result[0];
    
    // Verify numeric conversion
    expect(typeof service.base_price).toBe('number');
    expect(typeof service.solo_price).toBe('number');
    expect(typeof service.team_price).toBe('number');
    
    expect(service.base_price).toEqual(25.5);
    expect(service.solo_price).toEqual(30.0);
    expect(service.team_price).toEqual(45.0);
  });

  it('should return empty array when no active services exist', async () => {
    // Create only inactive services
    await db.insert(servicesTable)
      .values(inactiveService)
      .execute();

    const result = await getActiveServices();
    
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should maintain correct display order for active services', async () => {
    // Create services with mixed display orders
    const service3 = {
      ...testService1,
      name_en: 'Service Order 5',
      display_order: 5,
      is_active: true
    };
    
    const service4 = {
      ...testService2,
      name_en: 'Service Order 1',
      display_order: 1,
      is_active: true
    };

    await db.insert(servicesTable)
      .values([service3, service4])
      .execute();

    const result = await getActiveServices();

    expect(result).toHaveLength(2);
    expect(result[0].name_en).toEqual('Service Order 1');
    expect(result[0].display_order).toEqual(1);
    expect(result[1].name_en).toEqual('Service Order 5');
    expect(result[1].display_order).toEqual(5);
  });

  it('should verify services are saved correctly in database', async () => {
    const result = await db.insert(servicesTable)
      .values(testService1)
      .returning()
      .execute();

    expect(result).toHaveLength(1);
    
    // Query database directly to verify storage
    const savedServices = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result[0].id))
      .execute();

    expect(savedServices).toHaveLength(1);
    const saved = savedServices[0];
    
    // Verify database stores numeric values as strings
    expect(typeof saved.base_price).toBe('string');
    expect(saved.base_price).toEqual('25.50');
    expect(saved.is_active).toBe(true);
    expect(saved.created_at).toBeInstanceOf(Date);
  });
});