import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { subscriptionPlansTable } from '../db/schema';
import { getSubscriptionPlans, getActiveSubscriptionPlans } from '../handlers/get_subscriptions';

describe('getSubscriptionPlans', () => {
    beforeEach(createDB);
    afterEach(resetDB);

    it('should return empty array when no subscription plans exist', async () => {
        const result = await getSubscriptionPlans();
        expect(result).toHaveLength(0);
    });

    it('should fetch all subscription plans ordered by display_order', async () => {
        // Create test subscription plans with different display orders
        await db.insert(subscriptionPlansTable)
            .values([
                {
                    name_ar: 'خطة متقدمة',
                    name_en: 'Premium Plan',
                    description_ar: 'وصف الخطة المتقدمة',
                    description_en: 'Premium plan description',
                    price_monthly: '99.99',
                    price_yearly: '999.99',
                    services_included: '[1, 2, 3]',
                    max_bookings_per_month: 10,
                    is_active: true,
                    display_order: 2
                },
                {
                    name_ar: 'خطة أساسية',
                    name_en: 'Basic Plan',
                    description_ar: 'وصف الخطة الأساسية',
                    description_en: 'Basic plan description',
                    price_monthly: '49.99',
                    price_yearly: '499.99',
                    services_included: '[1]',
                    max_bookings_per_month: 5,
                    is_active: false,
                    display_order: 1
                },
                {
                    name_ar: 'خطة احترافية',
                    name_en: 'Professional Plan',
                    description_ar: 'وصف الخطة الاحترافية',
                    description_en: 'Professional plan description',
                    price_monthly: '149.99',
                    price_yearly: '1499.99',
                    services_included: '[1, 2, 3, 4]',
                    max_bookings_per_month: 20,
                    is_active: true,
                    display_order: 3
                }
            ])
            .execute();

        const results = await getSubscriptionPlans();

        expect(results).toHaveLength(3);
        
        // Should be ordered by display_order
        expect(results[0].name_en).toEqual('Basic Plan');
        expect(results[0].display_order).toEqual(1);
        expect(results[1].name_en).toEqual('Premium Plan');
        expect(results[1].display_order).toEqual(2);
        expect(results[2].name_en).toEqual('Professional Plan');
        expect(results[2].display_order).toEqual(3);
    });

    it('should include both active and inactive plans', async () => {
        await db.insert(subscriptionPlansTable)
            .values([
                {
                    name_ar: 'خطة نشطة',
                    name_en: 'Active Plan',
                    description_ar: 'وصف الخطة النشطة',
                    description_en: 'Active plan description',
                    price_monthly: '99.99',
                    price_yearly: '999.99',
                    services_included: '[1, 2]',
                    max_bookings_per_month: 10,
                    is_active: true,
                    display_order: 1
                },
                {
                    name_ar: 'خطة غير نشطة',
                    name_en: 'Inactive Plan',
                    description_ar: 'وصف الخطة غير النشطة',
                    description_en: 'Inactive plan description',
                    price_monthly: '49.99',
                    price_yearly: '499.99',
                    services_included: '[1]',
                    max_bookings_per_month: 5,
                    is_active: false,
                    display_order: 2
                }
            ])
            .execute();

        const results = await getSubscriptionPlans();

        expect(results).toHaveLength(2);
        expect(results.some(plan => plan.is_active === true)).toBe(true);
        expect(results.some(plan => plan.is_active === false)).toBe(true);
    });

    it('should convert numeric prices to numbers', async () => {
        await db.insert(subscriptionPlansTable)
            .values({
                name_ar: 'خطة اختبار',
                name_en: 'Test Plan',
                description_ar: 'وصف الخطة',
                description_en: 'Test plan description',
                price_monthly: '59.99',
                price_yearly: '599.99',
                services_included: '[1, 2]',
                max_bookings_per_month: 8,
                is_active: true,
                display_order: 1
            })
            .execute();

        const results = await getSubscriptionPlans();

        expect(results).toHaveLength(1);
        expect(typeof results[0].price_monthly).toBe('number');
        expect(typeof results[0].price_yearly).toBe('number');
        expect(results[0].price_monthly).toEqual(59.99);
        expect(results[0].price_yearly).toEqual(599.99);
    });

    it('should include all required fields', async () => {
        await db.insert(subscriptionPlansTable)
            .values({
                name_ar: 'خطة كاملة',
                name_en: 'Complete Plan',
                description_ar: 'وصف شامل للخطة',
                description_en: 'Complete plan description',
                price_monthly: '79.99',
                price_yearly: '799.99',
                services_included: '[1, 2, 3]',
                max_bookings_per_month: 12,
                is_active: true,
                display_order: 1
            })
            .execute();

        const results = await getSubscriptionPlans();

        expect(results).toHaveLength(1);
        const plan = results[0];
        
        expect(plan.id).toBeDefined();
        expect(plan.name_ar).toEqual('خطة كاملة');
        expect(plan.name_en).toEqual('Complete Plan');
        expect(plan.description_ar).toEqual('وصف شامل للخطة');
        expect(plan.description_en).toEqual('Complete plan description');
        expect(plan.price_monthly).toEqual(79.99);
        expect(plan.price_yearly).toEqual(799.99);
        expect(plan.services_included).toEqual('[1, 2, 3]');
        expect(plan.max_bookings_per_month).toEqual(12);
        expect(plan.is_active).toBe(true);
        expect(plan.display_order).toEqual(1);
        expect(plan.created_at).toBeInstanceOf(Date);
    });
});

describe('getActiveSubscriptionPlans', () => {
    beforeEach(createDB);
    afterEach(resetDB);

    it('should return empty array when no active subscription plans exist', async () => {
        // Create only inactive plans
        await db.insert(subscriptionPlansTable)
            .values({
                name_ar: 'خطة غير نشطة',
                name_en: 'Inactive Plan',
                description_ar: 'وصف',
                description_en: 'Description',
                price_monthly: '49.99',
                price_yearly: '499.99',
                services_included: '[1]',
                max_bookings_per_month: 5,
                is_active: false,
                display_order: 1
            })
            .execute();

        const result = await getActiveSubscriptionPlans();
        expect(result).toHaveLength(0);
    });

    it('should fetch only active subscription plans', async () => {
        await db.insert(subscriptionPlansTable)
            .values([
                {
                    name_ar: 'خطة نشطة 1',
                    name_en: 'Active Plan 1',
                    description_ar: 'وصف الخطة النشطة الأولى',
                    description_en: 'First active plan description',
                    price_monthly: '99.99',
                    price_yearly: '999.99',
                    services_included: '[1, 2, 3]',
                    max_bookings_per_month: 10,
                    is_active: true,
                    display_order: 2
                },
                {
                    name_ar: 'خطة غير نشطة',
                    name_en: 'Inactive Plan',
                    description_ar: 'وصف الخطة غير النشطة',
                    description_en: 'Inactive plan description',
                    price_monthly: '49.99',
                    price_yearly: '499.99',
                    services_included: '[1]',
                    max_bookings_per_month: 5,
                    is_active: false,
                    display_order: 1
                },
                {
                    name_ar: 'خطة نشطة 2',
                    name_en: 'Active Plan 2',
                    description_ar: 'وصف الخطة النشطة الثانية',
                    description_en: 'Second active plan description',
                    price_monthly: '149.99',
                    price_yearly: '1499.99',
                    services_included: '[1, 2, 3, 4]',
                    max_bookings_per_month: 20,
                    is_active: true,
                    display_order: 3
                }
            ])
            .execute();

        const results = await getActiveSubscriptionPlans();

        expect(results).toHaveLength(2);
        expect(results.every(plan => plan.is_active === true)).toBe(true);
        expect(results.some(plan => plan.name_en === 'Active Plan 1')).toBe(true);
        expect(results.some(plan => plan.name_en === 'Active Plan 2')).toBe(true);
        expect(results.some(plan => plan.name_en === 'Inactive Plan')).toBe(false);
    });

    it('should order active plans by display_order', async () => {
        await db.insert(subscriptionPlansTable)
            .values([
                {
                    name_ar: 'خطة نشطة ثالثة',
                    name_en: 'Active Plan Third',
                    description_ar: 'وصف',
                    description_en: 'Description',
                    price_monthly: '199.99',
                    price_yearly: '1999.99',
                    services_included: '[1, 2, 3, 4, 5]',
                    max_bookings_per_month: 30,
                    is_active: true,
                    display_order: 3
                },
                {
                    name_ar: 'خطة نشطة أولى',
                    name_en: 'Active Plan First',
                    description_ar: 'وصف',
                    description_en: 'Description',
                    price_monthly: '59.99',
                    price_yearly: '599.99',
                    services_included: '[1, 2]',
                    max_bookings_per_month: 8,
                    is_active: true,
                    display_order: 1
                },
                {
                    name_ar: 'خطة نشطة ثانية',
                    name_en: 'Active Plan Second',
                    description_ar: 'وصف',
                    description_en: 'Description',
                    price_monthly: '129.99',
                    price_yearly: '1299.99',
                    services_included: '[1, 2, 3, 4]',
                    max_bookings_per_month: 18,
                    is_active: true,
                    display_order: 2
                }
            ])
            .execute();

        const results = await getActiveSubscriptionPlans();

        expect(results).toHaveLength(3);
        expect(results[0].name_en).toEqual('Active Plan First');
        expect(results[0].display_order).toEqual(1);
        expect(results[1].name_en).toEqual('Active Plan Second');
        expect(results[1].display_order).toEqual(2);
        expect(results[2].name_en).toEqual('Active Plan Third');
        expect(results[2].display_order).toEqual(3);
    });

    it('should convert numeric prices to numbers for active plans', async () => {
        await db.insert(subscriptionPlansTable)
            .values({
                name_ar: 'خطة نشطة',
                name_en: 'Active Plan',
                description_ar: 'وصف الخطة النشطة',
                description_en: 'Active plan description',
                price_monthly: '89.99',
                price_yearly: '899.99',
                services_included: '[1, 2, 3]',
                max_bookings_per_month: 15,
                is_active: true,
                display_order: 1
            })
            .execute();

        const results = await getActiveSubscriptionPlans();

        expect(results).toHaveLength(1);
        expect(typeof results[0].price_monthly).toBe('number');
        expect(typeof results[0].price_yearly).toBe('number');
        expect(results[0].price_monthly).toEqual(89.99);
        expect(results[0].price_yearly).toEqual(899.99);
    });

    it('should include all required fields for active plans', async () => {
        await db.insert(subscriptionPlansTable)
            .values({
                name_ar: 'خطة نشطة مميزة',
                name_en: 'Premium Active Plan',
                description_ar: 'وصف تفصيلي للخطة المميزة',
                description_en: 'Detailed premium plan description',
                price_monthly: '199.99',
                price_yearly: '1999.99',
                services_included: '[1, 2, 3, 4, 5]',
                max_bookings_per_month: 25,
                is_active: true,
                display_order: 1
            })
            .execute();

        const results = await getActiveSubscriptionPlans();

        expect(results).toHaveLength(1);
        const plan = results[0];
        
        expect(plan.id).toBeDefined();
        expect(plan.name_ar).toEqual('خطة نشطة مميزة');
        expect(plan.name_en).toEqual('Premium Active Plan');
        expect(plan.description_ar).toEqual('وصف تفصيلي للخطة المميزة');
        expect(plan.description_en).toEqual('Detailed premium plan description');
        expect(plan.price_monthly).toEqual(199.99);
        expect(plan.price_yearly).toEqual(1999.99);
        expect(plan.services_included).toEqual('[1, 2, 3, 4, 5]');
        expect(plan.max_bookings_per_month).toEqual(25);
        expect(plan.is_active).toBe(true);
        expect(plan.display_order).toEqual(1);
        expect(plan.created_at).toBeInstanceOf(Date);
    });
});