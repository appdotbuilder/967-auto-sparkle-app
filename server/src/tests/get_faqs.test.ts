import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { faqTable } from '../db/schema';
import { getFAQs, getActiveFAQs, getFAQsByCategory } from '../handlers/get_faqs';

describe('getFAQs', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch all FAQs ordered by category and display_order', async () => {
    // Create test FAQs with different categories and display orders
    await db.insert(faqTable).values([
      {
        question_ar: 'ما هي خدماتكم؟',
        question_en: 'What are your services?',
        answer_ar: 'نحن نقدم خدمات تنظيف السيارات',
        answer_en: 'We provide car cleaning services',
        category: 'services',
        display_order: 2,
        is_active: true
      },
      {
        question_ar: 'كيف يمكنني الحجز؟',
        question_en: 'How can I book?',
        answer_ar: 'يمكنك الحجز عبر الموقع',
        answer_en: 'You can book through the website',
        category: 'booking',
        display_order: 1,
        is_active: false
      },
      {
        question_ar: 'ما هي الأسعار؟',
        question_en: 'What are the prices?',
        answer_ar: 'الأسعار تبدأ من 50 ريال',
        answer_en: 'Prices start from 50 SAR',
        category: 'pricing',
        display_order: 1,
        is_active: true
      },
      {
        question_ar: 'هل تقدمون خدمة منزلية؟',
        question_en: 'Do you provide home service?',
        answer_ar: 'نعم، نقدم خدمة منزلية',
        answer_en: 'Yes, we provide home service',
        category: 'services',
        display_order: 1,
        is_active: true
      }
    ]).execute();

    const result = await getFAQs();

    // Should return all FAQs (both active and inactive)
    expect(result).toHaveLength(4);

    // Should be ordered by category first, then display_order
    expect(result[0].category).toEqual('booking');
    expect(result[0].display_order).toEqual(1);
    
    expect(result[1].category).toEqual('pricing');
    expect(result[1].display_order).toEqual(1);
    
    expect(result[2].category).toEqual('services');
    expect(result[2].display_order).toEqual(1);
    
    expect(result[3].category).toEqual('services');
    expect(result[3].display_order).toEqual(2);

    // Verify data structure
    result.forEach(faq => {
      expect(faq.id).toBeDefined();
      expect(typeof faq.id).toBe('number');
      expect(faq.question_ar).toBeDefined();
      expect(faq.question_en).toBeDefined();
      expect(faq.answer_ar).toBeDefined();
      expect(faq.answer_en).toBeDefined();
      expect(faq.category).toBeDefined();
      expect(typeof faq.display_order).toBe('number');
      expect(typeof faq.is_active).toBe('boolean');
      expect(faq.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return empty array when no FAQs exist', async () => {
    const result = await getFAQs();
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle FAQs with null categories', async () => {
    // Create FAQ with null category
    await db.insert(faqTable).values({
      question_ar: 'سؤال عام',
      question_en: 'General question',
      answer_ar: 'جواب عام',
      answer_en: 'General answer',
      category: null,
      display_order: 1,
      is_active: true
    }).execute();

    const result = await getFAQs();
    expect(result).toHaveLength(1);
    expect(result[0].category).toBeNull();
  });
});

describe('getActiveFAQs', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch only active FAQs ordered by category and display_order', async () => {
    // Create test FAQs with mix of active and inactive
    await db.insert(faqTable).values([
      {
        question_ar: 'سؤال نشط 1',
        question_en: 'Active question 1',
        answer_ar: 'جواب نشط 1',
        answer_en: 'Active answer 1',
        category: 'services',
        display_order: 2,
        is_active: true
      },
      {
        question_ar: 'سؤال غير نشط',
        question_en: 'Inactive question',
        answer_ar: 'جواب غير نشط',
        answer_en: 'Inactive answer',
        category: 'booking',
        display_order: 1,
        is_active: false
      },
      {
        question_ar: 'سؤال نشط 2',
        question_en: 'Active question 2',
        answer_ar: 'جواب نشط 2',
        answer_en: 'Active answer 2',
        category: 'services',
        display_order: 1,
        is_active: true
      },
      {
        question_ar: 'سؤال نشط 3',
        question_en: 'Active question 3',
        answer_ar: 'جواب نشط 3',
        answer_en: 'Active answer 3',
        category: 'pricing',
        display_order: 1,
        is_active: true
      }
    ]).execute();

    const result = await getActiveFAQs();

    // Should return only active FAQs (3 out of 4)
    expect(result).toHaveLength(3);

    // Should be ordered by category first, then display_order
    expect(result[0].category).toEqual('pricing');
    expect(result[0].question_en).toEqual('Active question 3');
    
    expect(result[1].category).toEqual('services');
    expect(result[1].display_order).toEqual(1);
    expect(result[1].question_en).toEqual('Active question 2');
    
    expect(result[2].category).toEqual('services');
    expect(result[2].display_order).toEqual(2);
    expect(result[2].question_en).toEqual('Active question 1');

    // Verify all returned FAQs are active
    result.forEach(faq => {
      expect(faq.is_active).toBe(true);
    });
  });

  it('should return empty array when no active FAQs exist', async () => {
    // Create only inactive FAQs
    await db.insert(faqTable).values({
      question_ar: 'سؤال غير نشط',
      question_en: 'Inactive question',
      answer_ar: 'جواب غير نشط',
      answer_en: 'Inactive answer',
      category: 'general',
      display_order: 1,
      is_active: false
    }).execute();

    const result = await getActiveFAQs();
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });
});

describe('getFAQsByCategory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch FAQs filtered by category ordered by display_order', async () => {
    // Create test FAQs with different categories
    await db.insert(faqTable).values([
      {
        question_ar: 'سؤال خدمات 1',
        question_en: 'Services question 1',
        answer_ar: 'جواب خدمات 1',
        answer_en: 'Services answer 1',
        category: 'services',
        display_order: 3,
        is_active: true
      },
      {
        question_ar: 'سؤال حجز',
        question_en: 'Booking question',
        answer_ar: 'جواب حجز',
        answer_en: 'Booking answer',
        category: 'booking',
        display_order: 1,
        is_active: true
      },
      {
        question_ar: 'سؤال خدمات 2',
        question_en: 'Services question 2',
        answer_ar: 'جواب خدمات 2',
        answer_en: 'Services answer 2',
        category: 'services',
        display_order: 1,
        is_active: false
      },
      {
        question_ar: 'سؤال خدمات 3',
        question_en: 'Services question 3',
        answer_ar: 'جواب خدمات 3',
        answer_en: 'Services answer 3',
        category: 'services',
        display_order: 2,
        is_active: true
      }
    ]).execute();

    const result = await getFAQsByCategory('services');

    // Should return only services category FAQs (3 out of 4)
    expect(result).toHaveLength(3);

    // Should be ordered by display_order
    expect(result[0].display_order).toEqual(1);
    expect(result[0].question_en).toEqual('Services question 2');
    expect(result[0].is_active).toBe(false);
    
    expect(result[1].display_order).toEqual(2);
    expect(result[1].question_en).toEqual('Services question 3');
    
    expect(result[2].display_order).toEqual(3);
    expect(result[2].question_en).toEqual('Services question 1');

    // Verify all returned FAQs have the correct category
    result.forEach(faq => {
      expect(faq.category).toEqual('services');
    });
  });

  it('should return empty array when category does not exist', async () => {
    // Create FAQs with different category
    await db.insert(faqTable).values({
      question_ar: 'سؤال عام',
      question_en: 'General question',
      answer_ar: 'جواب عام',
      answer_en: 'General answer',
      category: 'general',
      display_order: 1,
      is_active: true
    }).execute();

    const result = await getFAQsByCategory('nonexistent');
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle null category search', async () => {
    // Create FAQs with null and non-null categories
    await db.insert(faqTable).values([
      {
        question_ar: 'سؤال بدون فئة',
        question_en: 'Question without category',
        answer_ar: 'جواب بدون فئة',
        answer_en: 'Answer without category',
        category: null,
        display_order: 2,
        is_active: true
      },
      {
        question_ar: 'سؤال بفئة',
        question_en: 'Question with category',
        answer_ar: 'جواب بفئة',
        answer_en: 'Answer with category',
        category: 'general',
        display_order: 1,
        is_active: true
      }
    ]).execute();

    // This will not match null values because we're using eq() with a string
    const result = await getFAQsByCategory('null');
    expect(result).toHaveLength(0);

    // Test with actual category
    const generalResult = await getFAQsByCategory('general');
    expect(generalResult).toHaveLength(1);
    expect(generalResult[0].category).toEqual('general');
  });

  it('should include both active and inactive FAQs for category', async () => {
    // Create mix of active and inactive FAQs in same category
    await db.insert(faqTable).values([
      {
        question_ar: 'سؤال نشط',
        question_en: 'Active question',
        answer_ar: 'جواب نشط',
        answer_en: 'Active answer',
        category: 'pricing',
        display_order: 1,
        is_active: true
      },
      {
        question_ar: 'سؤال غير نشط',
        question_en: 'Inactive question',
        answer_ar: 'جواب غير نشط',
        answer_en: 'Inactive answer',
        category: 'pricing',
        display_order: 2,
        is_active: false
      }
    ]).execute();

    const result = await getFAQsByCategory('pricing');
    
    expect(result).toHaveLength(2);
    expect(result[0].is_active).toBe(true);
    expect(result[1].is_active).toBe(false);
  });
});