import { type GalleryImage } from '../schema';

export const getGalleryImages = async (): Promise<GalleryImage[]> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching all gallery images for admin management,
    // ordered by display_order for organizing the before/after showcase.
    return [];
};

export const getFeaturedGalleryImages = async (): Promise<GalleryImage[]> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching featured before/after images for homepage display,
    // showcasing the best work examples to potential customers.
    return [];
};

export const getGalleryImagesByCategory = async (category: string): Promise<GalleryImage[]> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching gallery images filtered by category
    // (interior, exterior, detail, etc.) for organized portfolio display.
    return [];
};