import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pricingRulesTable, servicesTable, addOnsTable } from '../db/schema';
import { 
  getPricingRules, 
  getActivePricingRules, 
  calculateBookingPrice 
} from '../handlers/get_pricing_rules';

describe('getPricingRules', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all pricing rules', async () => {
    // Create test pricing rules
    await db.insert(pricingRulesTable).values([
      {
        rule_type: 'distance_fee',
        rule_config: JSON.stringify({ rate_per_km: 2.5, free_distance: 5 }),
        is_active: true
      },
      {
        rule_type: 'surge_pricing',
        rule_config: JSON.stringify({ multiplier: 1.5, peak_hours: [17, 18, 19] }),
        is_active: false
      }
    ]).execute();

    const result = await getPricingRules();

    expect(result).toHaveLength(2);
    expect(result[0].rule_type).toEqual('distance_fee');
    expect(result[0].is_active).toBe(true);
    expect(result[1].rule_type).toEqual('surge_pricing');
    expect(result[1].is_active).toBe(false);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no pricing rules exist', async () => {
    const result = await getPricingRules();
    expect(result).toHaveLength(0);
  });
});

describe('getActivePricingRules', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return only active pricing rules', async () => {
    // Create test pricing rules with mixed active status
    await db.insert(pricingRulesTable).values([
      {
        rule_type: 'distance_fee',
        rule_config: JSON.stringify({ rate_per_km: 2.5, free_distance: 5 }),
        is_active: true
      },
      {
        rule_type: 'surge_pricing',
        rule_config: JSON.stringify({ multiplier: 1.5 }),
        is_active: false
      },
      {
        rule_type: 'vehicle_multiplier',
        rule_config: JSON.stringify({ suv: 1.2, pickup: 1.5 }),
        is_active: true
      }
    ]).execute();

    const result = await getActivePricingRules();

    expect(result).toHaveLength(2);
    result.forEach(rule => {
      expect(rule.is_active).toBe(true);
    });
    
    const ruleTypes = result.map(r => r.rule_type);
    expect(ruleTypes).toContain('distance_fee');
    expect(ruleTypes).toContain('vehicle_multiplier');
    expect(ruleTypes).not.toContain('surge_pricing');
  });

  it('should return empty array when no active rules exist', async () => {
    // Create only inactive rules
    await db.insert(pricingRulesTable).values([
      {
        rule_type: 'distance_fee',
        rule_config: JSON.stringify({ rate_per_km: 2.5 }),
        is_active: false
      }
    ]).execute();

    const result = await getActivePricingRules();
    expect(result).toHaveLength(0);
  });
});

describe('calculateBookingPrice', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should calculate basic price without distance or add-ons', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '80.00',
      team_price: '120.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    const serviceId = serviceResult[0].id;

    const result = await calculateBookingPrice(serviceId, 'solo', 'sedan');

    expect(result.basePrice).toEqual(80);
    expect(result.distanceFee).toEqual(0);
    expect(result.addOnTotal).toEqual(0);
    expect(result.totalPrice).toEqual(80);
  });

  it('should calculate team execution price', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '80.00',
      team_price: '120.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    const serviceId = serviceResult[0].id;

    const result = await calculateBookingPrice(serviceId, 'team', 'sedan');

    expect(result.basePrice).toEqual(120);
    expect(result.totalPrice).toEqual(120);
  });

  it('should calculate distance fees correctly', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '80.00',
      team_price: '120.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create distance fee pricing rule
    await db.insert(pricingRulesTable).values({
      rule_type: 'distance_fee',
      rule_config: JSON.stringify({ rate_per_km: 3.0, free_distance: 10 }),
      is_active: true
    }).execute();

    const serviceId = serviceResult[0].id;

    // Test distance within free range
    const result1 = await calculateBookingPrice(serviceId, 'solo', 'sedan', 8);
    expect(result1.distanceFee).toEqual(0);
    expect(result1.totalPrice).toEqual(80);

    // Test distance beyond free range
    const result2 = await calculateBookingPrice(serviceId, 'solo', 'sedan', 15);
    expect(result2.distanceFee).toEqual(15); // (15 - 10) * 3.0
    expect(result2.totalPrice).toEqual(95); // 80 + 15
  });

  it('should calculate add-on prices correctly', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '80.00',
      team_price: '120.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create test add-ons
    const addOnResults = await db.insert(addOnsTable).values([
      {
        name_ar: 'تنظيف النوافذ',
        name_en: 'Window Cleaning',
        description_ar: 'تنظيف النوافذ',
        description_en: 'Window cleaning service',
        price: '25.00',
        estimated_duration: 30,
        is_active: true,
        display_order: 1
      },
      {
        name_ar: 'تنظيف السجاد',
        name_en: 'Carpet Cleaning',
        description_ar: 'تنظيف السجاد',
        description_en: 'Carpet cleaning service',
        price: '35.00',
        estimated_duration: 45,
        is_active: true,
        display_order: 2
      }
    ]).returning().execute();

    const serviceId = serviceResult[0].id;
    const addOnIds = addOnResults.map(addOn => addOn.id);

    const result = await calculateBookingPrice(serviceId, 'solo', 'sedan', undefined, addOnIds);

    expect(result.basePrice).toEqual(80);
    expect(result.addOnTotal).toEqual(60); // 25 + 35
    expect(result.totalPrice).toEqual(140); // 80 + 60
  });

  it('should apply vehicle type multipliers', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '100.00',
      team_price: '150.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create vehicle multiplier pricing rule
    await db.insert(pricingRulesTable).values({
      rule_type: 'vehicle_multiplier',
      rule_config: JSON.stringify({ sedan: 1.0, suv: 1.2, pickup: 1.5 }),
      is_active: true
    }).execute();

    const serviceId = serviceResult[0].id;

    // Test sedan (no multiplier)
    const sedanResult = await calculateBookingPrice(serviceId, 'solo', 'sedan');
    expect(sedanResult.basePrice).toEqual(100);
    expect(sedanResult.totalPrice).toEqual(100);

    // Test SUV (1.2x multiplier)
    const suvResult = await calculateBookingPrice(serviceId, 'solo', 'suv');
    expect(suvResult.basePrice).toEqual(100);
    expect(suvResult.totalPrice).toEqual(120); // 100 * 1.2

    // Test pickup (1.5x multiplier)
    const pickupResult = await calculateBookingPrice(serviceId, 'solo', 'pickup');
    expect(pickupResult.basePrice).toEqual(100);
    expect(pickupResult.totalPrice).toEqual(150); // 100 * 1.5
  });

  it('should handle complex pricing with all factors', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف شاملة',
      name_en: 'Complete Cleaning Service',
      description_ar: 'وصف الخدمة الشاملة',
      description_en: 'Complete service description',
      base_price: '75.00',
      solo_price: '100.00',
      team_price: '150.00',
      estimated_duration: 180,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create add-on
    const addOnResult = await db.insert(addOnsTable).values({
      name_ar: 'خدمة إضافية',
      name_en: 'Extra Service',
      description_ar: 'وصف الخدمة الإضافية',
      description_en: 'Extra service description',
      price: '30.00',
      estimated_duration: 60,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create pricing rules
    await db.insert(pricingRulesTable).values([
      {
        rule_type: 'distance_fee',
        rule_config: JSON.stringify({ rate_per_km: 2.0, free_distance: 5 }),
        is_active: true
      },
      {
        rule_type: 'vehicle_multiplier',
        rule_config: JSON.stringify({ sedan: 1.0, suv: 1.3, pickup: 1.6 }),
        is_active: true
      }
    ]).execute();

    const serviceId = serviceResult[0].id;
    const addOnIds = [addOnResult[0].id];

    const result = await calculateBookingPrice(serviceId, 'team', 'suv', 12, addOnIds);

    expect(result.basePrice).toEqual(150); // team price
    expect(result.distanceFee).toEqual(14); // (12 - 5) * 2.0
    expect(result.addOnTotal).toEqual(30); // add-on price
    expect(result.totalPrice).toEqual(239); // (150 * 1.3) + 14 + 30 = 195 + 14 + 30
  });

  it('should throw error for non-existent service', async () => {
    expect(calculateBookingPrice(999, 'solo', 'sedan')).rejects.toThrow(/Service with ID 999 not found/i);
  });

  it('should handle invalid pricing rule configurations gracefully', async () => {
    // Create test service
    const serviceResult = await db.insert(servicesTable).values({
      name_ar: 'خدمة تنظيف',
      name_en: 'Cleaning Service',
      description_ar: 'وصف الخدمة',
      description_en: 'Service description',
      base_price: '50.00',
      solo_price: '80.00',
      team_price: '120.00',
      estimated_duration: 120,
      is_active: true,
      display_order: 1
    }).returning().execute();

    // Create pricing rule with invalid JSON
    await db.insert(pricingRulesTable).values({
      rule_type: 'distance_fee',
      rule_config: 'invalid json',
      is_active: true
    }).execute();

    const serviceId = serviceResult[0].id;

    // Should not throw error and return basic price calculation
    const result = await calculateBookingPrice(serviceId, 'solo', 'sedan', 10);

    expect(result.basePrice).toEqual(80);
    expect(result.distanceFee).toEqual(0); // Should be 0 due to invalid config
    expect(result.totalPrice).toEqual(80);
  });
});