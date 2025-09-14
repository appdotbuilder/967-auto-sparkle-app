import { db } from '../db';
import { pricingRulesTable, servicesTable, addOnsTable } from '../db/schema';
import { type PricingRule } from '../schema';
import { eq, and } from 'drizzle-orm';

export const getPricingRules = async (): Promise<PricingRule[]> => {
  try {
    const results = await db.select()
      .from(pricingRulesTable)
      .execute();

    // Convert numeric fields back to numbers
    return results.map(rule => ({
      ...rule,
      id: rule.id,
      rule_type: rule.rule_type,
      rule_config: rule.rule_config,
      is_active: rule.is_active,
      created_at: rule.created_at,
      updated_at: rule.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch pricing rules:', error);
    throw error;
  }
};

export const getActivePricingRules = async (): Promise<PricingRule[]> => {
  try {
    const results = await db.select()
      .from(pricingRulesTable)
      .where(eq(pricingRulesTable.is_active, true))
      .execute();

    return results.map(rule => ({
      ...rule,
      id: rule.id,
      rule_type: rule.rule_type,
      rule_config: rule.rule_config,
      is_active: rule.is_active,
      created_at: rule.created_at,
      updated_at: rule.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch active pricing rules:', error);
    throw error;
  }
};

export const calculateBookingPrice = async (
    serviceId: number,
    executionType: 'solo' | 'team',
    vehicleType: 'sedan' | 'suv' | 'pickup',
    distanceKm?: number,
    addOnIds?: number[]
): Promise<{ basePrice: number; distanceFee: number; addOnTotal: number; totalPrice: number }> => {
  try {
    // Get service details
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    if (services.length === 0) {
      throw new Error(`Service with ID ${serviceId} not found`);
    }

    const service = services[0];
    
    // Calculate base price based on execution type
    const basePrice = executionType === 'solo' 
      ? parseFloat(service.solo_price)
      : parseFloat(service.team_price);

    // Calculate distance fee from active pricing rules
    let distanceFee = 0;
    if (distanceKm && distanceKm > 0) {
      const activePricingRules = await getActivePricingRules();
      
      for (const rule of activePricingRules) {
        if (rule.rule_type === 'distance_fee') {
          try {
            const config = JSON.parse(rule.rule_config);
            // Apply distance fee calculation based on rule configuration
            if (config.rate_per_km && distanceKm > (config.free_distance || 0)) {
              const chargeableDistance = distanceKm - (config.free_distance || 0);
              distanceFee += chargeableDistance * config.rate_per_km;
            }
          } catch (parseError) {
            console.error('Error parsing pricing rule config:', parseError);
          }
        }
      }
    }

    // Calculate add-ons total
    let addOnTotal = 0;
    if (addOnIds && addOnIds.length > 0) {
      const addOnResults = await db.select()
        .from(addOnsTable)
        .where(and(
          eq(addOnsTable.is_active, true),
          // Note: Using individual queries for each add-on ID since drizzle doesn't have a simple IN operator
        ))
        .execute();

      // Filter add-ons by the requested IDs
      const requestedAddOns = addOnResults.filter(addOn => addOnIds.includes(addOn.id));
      addOnTotal = requestedAddOns.reduce((total, addOn) => total + parseFloat(addOn.price), 0);
    }

    // Apply vehicle type multipliers from pricing rules
    let vehicleMultiplier = 1;
    const activePricingRules = await getActivePricingRules();
    
    for (const rule of activePricingRules) {
      if (rule.rule_type === 'vehicle_multiplier') {
        try {
          const config = JSON.parse(rule.rule_config);
          if (config[vehicleType]) {
            vehicleMultiplier = config[vehicleType];
            break;
          }
        } catch (parseError) {
          console.error('Error parsing vehicle multiplier rule:', parseError);
        }
      }
    }

    // Calculate total price
    const totalPrice = (basePrice * vehicleMultiplier) + distanceFee + addOnTotal;

    return {
      basePrice,
      distanceFee,
      addOnTotal,
      totalPrice
    };
  } catch (error) {
    console.error('Failed to calculate booking price:', error);
    throw error;
  }
};