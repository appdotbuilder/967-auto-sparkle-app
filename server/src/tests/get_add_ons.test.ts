import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { addOnsTable } from '../db/schema';
import { getAddOns, getActiveAddOns } from '../handlers/get_add_ons';

// Test add-on data
const testAddOns = [
  {
    name_ar: 'تنظيف الداخلية',
    name_en: 'Interior Cleaning',
    description_ar: 'تنظيف شامل للداخلية',
    description_en: 'Complete interior cleaning',
    price: '50.00',
    estimated_duration: 30,
    is_active: true,
    display_order: 1
  },
  {
    name_ar: 'تنظيف المحرك',
    name_en: 'Engine Cleaning',
    description_ar: 'تنظيف المحرك من الخارج',
    description_en: 'External engine cleaning',
    price: '75.50',
    estimated_duration: 45,
    is_active: true,
    display_order: 2
  },
  {
    name_ar: 'تلميع الإطارات',
    name_en: 'Tire Shine',
    description_ar: 'تلميع وحماية الإطارات',
    description_en: 'Tire polish and protection',
    price: '25.00',
    estimated_duration: 15,
    is_active: false,
    display_order: 3
  },
  {
    name_ar: 'تنظيف الجنوط',
    name_en: 'Wheel Cleaning',
    description_ar: 'تنظيف الجنوط والفرامل',
    description_en: 'Wheel and brake cleaning',
    price: '35.75',
    estimated_duration: 20,
    is_active: true,
    display_order: 0
  }
];

describe('getAddOns', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all add-ons ordered by display_order', async () => {
    // Insert test data
    await db.insert(addOnsTable).values(testAddOns).execute();

    const result = await getAddOns();

    expect(result).toHaveLength(4);

    // Verify ordering by display_order (0, 1, 2, 3)
    expect(result[0].name_en).toEqual('Wheel Cleaning'); // display_order: 0
    expect(result[1].name_en).toEqual('Interior Cleaning'); // display_order: 1
    expect(result[2].name_en).toEqual('Engine Cleaning'); // display_order: 2
    expect(result[3].name_en).toEqual('Tire Shine'); // display_order: 3

    // Verify numeric conversion
    expect(typeof result[0].price).toBe('number');
    expect(result[0].price).toEqual(35.75);
    expect(result[1].price).toEqual(50.00);
    expect(result[2].price).toEqual(75.50);
    expect(result[3].price).toEqual(25.00);

    // Verify all fields are present
    expect(result[0].id).toBeDefined();
    expect(result[0].name_ar).toEqual('تنظيف الجنوط');
    expect(result[0].description_ar).toEqual('تنظيف الجنوط والفرامل');
    expect(result[0].estimated_duration).toEqual(20);
    expect(result[0].is_active).toEqual(true);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no add-ons exist', async () => {
    const result = await getAddOns();

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should include both active and inactive add-ons', async () => {
    // Insert mix of active and inactive add-ons
    await db.insert(addOnsTable).values([
      testAddOns[0], // active
      testAddOns[2]  // inactive
    ]).execute();

    const result = await getAddOns();

    expect(result).toHaveLength(2);
    
    // Find active and inactive add-ons
    const activeAddOn = result.find(addOn => addOn.is_active === true);
    const inactiveAddOn = result.find(addOn => addOn.is_active === false);
    
    expect(activeAddOn).toBeDefined();
    expect(inactiveAddOn).toBeDefined();
    expect(activeAddOn!.name_en).toEqual('Interior Cleaning');
    expect(inactiveAddOn!.name_en).toEqual('Tire Shine');
  });
});

describe('getActiveAddOns', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return only active add-ons ordered by display_order', async () => {
    // Insert test data
    await db.insert(addOnsTable).values(testAddOns).execute();

    const result = await getActiveAddOns();

    expect(result).toHaveLength(3);

    // Verify all returned add-ons are active
    result.forEach(addOn => {
      expect(addOn.is_active).toBe(true);
    });

    // Verify ordering by display_order (0, 1, 2)
    expect(result[0].name_en).toEqual('Wheel Cleaning'); // display_order: 0
    expect(result[1].name_en).toEqual('Interior Cleaning'); // display_order: 1
    expect(result[2].name_en).toEqual('Engine Cleaning'); // display_order: 2

    // Verify numeric conversion
    expect(typeof result[0].price).toBe('number');
    expect(result[0].price).toEqual(35.75);
    expect(result[1].price).toEqual(50.00);
    expect(result[2].price).toEqual(75.50);
  });

  it('should return empty array when no active add-ons exist', async () => {
    // Insert only inactive add-ons
    await db.insert(addOnsTable).values([{
      ...testAddOns[0],
      is_active: false
    }]).execute();

    const result = await getActiveAddOns();

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should exclude inactive add-ons', async () => {
    // Insert mix of active and inactive add-ons
    await db.insert(addOnsTable).values(testAddOns).execute();

    const result = await getActiveAddOns();

    expect(result).toHaveLength(3);

    // Verify no inactive add-ons are included
    const inactiveAddOn = result.find(addOn => addOn.name_en === 'Tire Shine');
    expect(inactiveAddOn).toBeUndefined();

    // Verify active add-ons are included
    const activeAddOnNames = result.map(addOn => addOn.name_en);
    expect(activeAddOnNames).toContain('Interior Cleaning');
    expect(activeAddOnNames).toContain('Engine Cleaning');
    expect(activeAddOnNames).toContain('Wheel Cleaning');
  });

  it('should return all fields for active add-ons', async () => {
    // Insert one active add-on
    await db.insert(addOnsTable).values([testAddOns[0]]).execute();

    const result = await getActiveAddOns();

    expect(result).toHaveLength(1);
    
    const addOn = result[0];
    expect(addOn.id).toBeDefined();
    expect(addOn.name_ar).toEqual('تنظيف الداخلية');
    expect(addOn.name_en).toEqual('Interior Cleaning');
    expect(addOn.description_ar).toEqual('تنظيف شامل للداخلية');
    expect(addOn.description_en).toEqual('Complete interior cleaning');
    expect(addOn.price).toEqual(50.00);
    expect(addOn.estimated_duration).toEqual(30);
    expect(addOn.is_active).toBe(true);
    expect(addOn.display_order).toEqual(1);
    expect(addOn.created_at).toBeInstanceOf(Date);
    expect(addOn.updated_at).toBeInstanceOf(Date);
  });
});