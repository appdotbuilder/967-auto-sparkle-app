import { type Service } from '../schema';

export const getServices = async (): Promise<Service[]> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching all car wash services from the database,
    // ordered by display_order, for use in the customer booking wizard and admin management.
    return [];
};

export const getActiveServices = async (): Promise<Service[]> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching only active car wash services from the database,
    // ordered by display_order, for display to customers in the booking flow.
    return [];
};