import { db } from '../db';
import { 
  customersTable, 
  servicesTable, 
  addOnsTable, 
  bookingsTable, 
  bookingAddOnsTable,
  pricingRulesTable 
} from '../db/schema';
import { type CreateBookingInput, type Booking } from '../schema';
import { eq, and } from 'drizzle-orm';

export const createBooking = async (input: CreateBookingInput): Promise<Booking> => {
  try {
    // 1. Find or create customer by phone
    let customer = await db.select()
      .from(customersTable)
      .where(eq(customersTable.phone, input.customer_phone))
      .execute();

    let customerId: number;
    
    if (customer.length === 0) {
      // Create new customer
      const newCustomer = await db.insert(customersTable)
        .values({
          name: input.customer_name,
          phone: input.customer_phone,
          whatsapp_verified: false,
          preferred_language: input.customer_language
        })
        .returning()
        .execute();
      
      customerId = newCustomer[0].id;
    } else {
      // Update existing customer if needed
      customerId = customer[0].id;
      
      // Update customer name if it has changed
      if (customer[0].name !== input.customer_name || customer[0].preferred_language !== input.customer_language) {
        await db.update(customersTable)
          .set({
            name: input.customer_name,
            preferred_language: input.customer_language,
            updated_at: new Date()
          })
          .where(eq(customersTable.id, customerId))
          .execute();
      }
    }

    // 2. Get service details to calculate pricing
    const service = await db.select()
      .from(servicesTable)
      .where(and(
        eq(servicesTable.id, input.service_id),
        eq(servicesTable.is_active, true)
      ))
      .execute();

    if (service.length === 0) {
      throw new Error('Service not found or inactive');
    }

    const serviceData = service[0];
    
    // Calculate base price based on execution type
    let basePrice: number;
    if (input.execution_type === 'solo') {
      basePrice = parseFloat(serviceData.solo_price);
    } else {
      basePrice = parseFloat(serviceData.team_price);
    }

    // 3. Calculate distance fee if distance is provided
    let distanceFee = 0;
    if (input.distance_km && input.distance_km > 0) {
      // Get active distance pricing rules
      const distanceRules = await db.select()
        .from(pricingRulesTable)
        .where(and(
          eq(pricingRulesTable.rule_type, 'distance_fee'),
          eq(pricingRulesTable.is_active, true)
        ))
        .execute();

      if (distanceRules.length > 0) {
        try {
          const ruleConfig = JSON.parse(distanceRules[0].rule_config);
          // Assuming rule config like: { "per_km": 5, "free_km": 10 }
          if (input.distance_km > (ruleConfig.free_km || 0)) {
            const chargeableKm = input.distance_km - (ruleConfig.free_km || 0);
            distanceFee = chargeableKm * (ruleConfig.per_km || 0);
          }
        } catch (error) {
          console.error('Error parsing distance rule config:', error);
          // Continue without distance fee if config is invalid
        }
      }
    }

    // 4. Calculate add-ons price if any
    let addOnsTotal = 0;
    const selectedAddOns: Array<{ id: number; price: number }> = [];

    if (input.add_on_ids && input.add_on_ids.length > 0) {
      const addOns = await db.select()
        .from(addOnsTable)
        .where(and(
          eq(addOnsTable.is_active, true)
        ))
        .execute();

      for (const addOnId of input.add_on_ids) {
        const addOn = addOns.find(a => a.id === addOnId);
        if (addOn) {
          const price = parseFloat(addOn.price);
          addOnsTotal += price;
          selectedAddOns.push({ id: addOn.id, price });
        }
      }
    }

    // 5. Calculate total price
    const totalPrice = basePrice + distanceFee + addOnsTotal;

    // 6. Generate unique order number
    const timestamp = Date.now();
    const randomSuffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const orderNumber = `967AS${timestamp}${randomSuffix}`;

    // 7. Create booking record
    const bookingResult = await db.insert(bookingsTable)
      .values({
        order_number: orderNumber,
        customer_id: customerId,
        service_id: input.service_id,
        vehicle_type: input.vehicle_type,
        execution_type: input.execution_type,
        scheduled_date: input.scheduled_date,
        scheduled_time: input.scheduled_time,
        location_address: input.location_address,
        location_lat: input.location_lat,
        location_lng: input.location_lng,
        location_notes: input.location_notes || null,
        distance_km: input.distance_km || null,
        base_price: basePrice.toString(),
        distance_fee: distanceFee.toString(),
        total_price: totalPrice.toString(),
        payment_method: input.payment_method,
        status: 'pending',
        notes: null
      })
      .returning()
      .execute();

    const booking = bookingResult[0];

    // 8. Create booking add-ons records
    if (selectedAddOns.length > 0) {
      const bookingAddOnsData = selectedAddOns.map(addOn => ({
        booking_id: booking.id,
        add_on_id: addOn.id,
        price: addOn.price.toString()
      }));

      await db.insert(bookingAddOnsTable)
        .values(bookingAddOnsData)
        .execute();
    }

    // Convert numeric fields back to numbers before returning
    return {
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    };

  } catch (error) {
    console.error('Booking creation failed:', error);
    throw error;
  }
};