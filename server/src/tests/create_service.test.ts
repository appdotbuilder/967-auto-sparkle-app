import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type CreateServiceInput } from '../schema';
import { createService } from '../handlers/create_service';
import { eq } from 'drizzle-orm';

// Complete test input with all required fields
const testInput: CreateServiceInput = {
  name_ar: 'غسيل سيارة متقدم',
  name_en: 'Premium Car Wash',
  description_ar: 'خدمة غسيل سيارة شاملة مع تنظيف داخلي وخارجي',
  description_en: 'Complete car washing service with interior and exterior cleaning',
  base_price: 50.00,
  solo_price: 45.00,
  team_price: 60.00,
  estimated_duration: 90,
  is_active: true,
  display_order: 1,
  image_url: 'https://example.com/service-image.jpg'
};

describe('createService', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a service with all fields', async () => {
    const result = await createService(testInput);

    // Basic field validation
    expect(result.name_ar).toEqual('غسيل سيارة متقدم');
    expect(result.name_en).toEqual('Premium Car Wash');
    expect(result.description_ar).toEqual(testInput.description_ar);
    expect(result.description_en).toEqual(testInput.description_en);
    expect(result.base_price).toEqual(50.00);
    expect(typeof result.base_price).toBe('number');
    expect(result.solo_price).toEqual(45.00);
    expect(typeof result.solo_price).toBe('number');
    expect(result.team_price).toEqual(60.00);
    expect(typeof result.team_price).toBe('number');
    expect(result.estimated_duration).toEqual(90);
    expect(result.is_active).toBe(true);
    expect(result.display_order).toEqual(1);
    expect(result.image_url).toEqual('https://example.com/service-image.jpg');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save service to database', async () => {
    const result = await createService(testInput);

    // Query using proper drizzle syntax
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    expect(services).toHaveLength(1);
    const service = services[0];
    expect(service.name_ar).toEqual('غسيل سيارة متقدم');
    expect(service.name_en).toEqual('Premium Car Wash');
    expect(service.description_ar).toEqual(testInput.description_ar);
    expect(service.description_en).toEqual(testInput.description_en);
    expect(parseFloat(service.base_price)).toEqual(50.00);
    expect(parseFloat(service.solo_price)).toEqual(45.00);
    expect(parseFloat(service.team_price)).toEqual(60.00);
    expect(service.estimated_duration).toEqual(90);
    expect(service.is_active).toBe(true);
    expect(service.display_order).toEqual(1);
    expect(service.image_url).toEqual('https://example.com/service-image.jpg');
    expect(service.created_at).toBeInstanceOf(Date);
    expect(service.updated_at).toBeInstanceOf(Date);
  });

  it('should apply default values for optional fields', async () => {
    const minimalInput: CreateServiceInput = {
      name_ar: 'خدمة بسيطة',
      name_en: 'Basic Service',
      description_ar: 'وصف بسيط',
      description_en: 'Simple description',
      base_price: 25.50,
      solo_price: 25.50,
      team_price: 30.00,
      estimated_duration: 60
    };

    const result = await createService(minimalInput);

    expect(result.is_active).toBe(true); // Default from Zod schema or handler
    expect(result.display_order).toEqual(0); // Default from Zod schema or handler
    expect(result.image_url).toBe(null); // Default null for optional field
    expect(result.base_price).toEqual(25.50);
    expect(typeof result.base_price).toBe('number');
    expect(result.solo_price).toEqual(25.50);
    expect(result.team_price).toEqual(30.00);
  });

  it('should handle decimal prices correctly', async () => {
    const decimalInput: CreateServiceInput = {
      name_ar: 'خدمة بأسعار عشرية',
      name_en: 'Decimal Price Service',
      description_ar: 'خدمة لاختبار الأسعار العشرية',
      description_en: 'Service to test decimal prices',
      base_price: 29.99,
      solo_price: 27.75,
      team_price: 35.25,
      estimated_duration: 45
    };

    const result = await createService(decimalInput);

    expect(result.base_price).toEqual(29.99);
    expect(result.solo_price).toEqual(27.75);
    expect(result.team_price).toEqual(35.25);

    // Verify in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    const service = services[0];
    expect(parseFloat(service.base_price)).toEqual(29.99);
    expect(parseFloat(service.solo_price)).toEqual(27.75);
    expect(parseFloat(service.team_price)).toEqual(35.25);
  });

  it('should handle Arabic and English localized content', async () => {
    const localizedInput: CreateServiceInput = {
      name_ar: 'غسيل فاخر مع تلميع',
      name_en: 'Luxury Wash with Polish',
      description_ar: 'خدمة غسيل فاخرة تشمل التنظيف والتلميع والحماية',
      description_en: 'Premium washing service including cleaning, polishing and protection',
      base_price: 75.00,
      solo_price: 70.00,
      team_price: 85.00,
      estimated_duration: 120,
      is_active: true,
      display_order: 5
    };

    const result = await createService(localizedInput);

    expect(result.name_ar).toEqual('غسيل فاخر مع تلميع');
    expect(result.name_en).toEqual('Luxury Wash with Polish');
    expect(result.description_ar).toEqual(localizedInput.description_ar);
    expect(result.description_en).toEqual(localizedInput.description_en);
    expect(result.estimated_duration).toEqual(120);
    expect(result.display_order).toEqual(5);
  });

  it('should handle null image_url correctly', async () => {
    const inputWithNullImage: CreateServiceInput = {
      name_ar: 'خدمة بدون صورة',
      name_en: 'Service Without Image',
      description_ar: 'خدمة لاختبار الصورة الفارغة',
      description_en: 'Service to test null image',
      base_price: 40.00,
      solo_price: 35.00,
      team_price: 45.00,
      estimated_duration: 75,
      image_url: null
    };

    const result = await createService(inputWithNullImage);

    expect(result.image_url).toBe(null);

    // Verify in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    expect(services[0].image_url).toBe(null);
  });

  it('should set is_active to false when explicitly provided', async () => {
    const inactiveInput: CreateServiceInput = {
      name_ar: 'خدمة غير نشطة',
      name_en: 'Inactive Service',
      description_ar: 'خدمة لاختبار الحالة غير النشطة',
      description_en: 'Service to test inactive status',
      base_price: 20.00,
      solo_price: 18.00,
      team_price: 25.00,
      estimated_duration: 30,
      is_active: false,
      display_order: 10
    };

    const result = await createService(inactiveInput);

    expect(result.is_active).toBe(false);

    // Verify in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    expect(services[0].is_active).toBe(false);
  });
});