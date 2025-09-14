import { db } from '../db';
import { subscriptionPlansTable } from '../db/schema';
import { type SubscriptionPlan } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
    try {
        const results = await db.select()
            .from(subscriptionPlansTable)
            .orderBy(asc(subscriptionPlansTable.display_order))
            .execute();

        // Convert numeric fields back to numbers
        return results.map(plan => ({
            ...plan,
            price_monthly: parseFloat(plan.price_monthly),
            price_yearly: parseFloat(plan.price_yearly)
        }));
    } catch (error) {
        console.error('Failed to fetch subscription plans:', error);
        throw error;
    }
};

export const getActiveSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
    try {
        const results = await db.select()
            .from(subscriptionPlansTable)
            .where(eq(subscriptionPlansTable.is_active, true))
            .orderBy(asc(subscriptionPlansTable.display_order))
            .execute();

        // Convert numeric fields back to numbers
        return results.map(plan => ({
            ...plan,
            price_monthly: parseFloat(plan.price_monthly),
            price_yearly: parseFloat(plan.price_yearly)
        }));
    } catch (error) {
        console.error('Failed to fetch active subscription plans:', error);
        throw error;
    }
};