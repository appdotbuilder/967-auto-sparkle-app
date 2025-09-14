import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { whatsappTemplatesTable } from '../db/schema';
import { 
  getWhatsAppTemplates, 
  getActiveWhatsAppTemplates, 
  getWhatsAppTemplate,
  sendWhatsAppMessage 
} from '../handlers/get_whatsapp_templates';
import { eq } from 'drizzle-orm';

// Test template data
const testTemplates = [
  {
    template_key: 'booking_confirmation',
    message_ar: 'مرحباً {{customer_name}}، تم تأكيد حجزك رقم {{order_number}} لخدمة {{service_name}}',
    message_en: 'Hello {{customer_name}}, your booking #{{order_number}} for {{service_name}} has been confirmed',
    is_active: true
  },
  {
    template_key: 'on_the_way',
    message_ar: 'فريقنا في الطريق إليك لتقديم خدمة {{service_name}}',
    message_en: 'Our team is on the way to provide {{service_name}} service',
    is_active: true
  },
  {
    template_key: 'completed',
    message_ar: 'تم إكمال خدمة {{service_name}} بنجاح. شكراً لاختيارك خدماتنا!',
    message_en: 'Your {{service_name}} service has been completed successfully. Thank you for choosing our services!',
    is_active: true
  },
  {
    template_key: 'reminder',
    message_ar: 'تذكير: لديك موعد غداً لخدمة {{service_name}} في {{scheduled_time}}',
    message_en: 'Reminder: You have an appointment tomorrow for {{service_name}} at {{scheduled_time}}',
    is_active: false
  },
  {
    template_key: 'cancelled',
    message_ar: 'تم إلغاء حجزك رقم {{order_number}}',
    message_en: 'Your booking #{{order_number}} has been cancelled',
    is_active: true
  }
];

describe('WhatsApp Templates Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test templates
  const createTestTemplates = async () => {
    for (const template of testTemplates) {
      await db.insert(whatsappTemplatesTable)
        .values(template)
        .execute();
    }
  };

  describe('getWhatsAppTemplates', () => {
    it('should return empty array when no templates exist', async () => {
      const result = await getWhatsAppTemplates();
      
      expect(result).toHaveLength(0);
    });

    it('should return all templates', async () => {
      await createTestTemplates();
      
      const result = await getWhatsAppTemplates();
      
      expect(result).toHaveLength(5);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('template_key');
      expect(result[0]).toHaveProperty('message_ar');
      expect(result[0]).toHaveProperty('message_en');
      expect(result[0]).toHaveProperty('is_active');
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);
    });

    it('should return both active and inactive templates', async () => {
      await createTestTemplates();
      
      const result = await getWhatsAppTemplates();
      
      const activeTemplates = result.filter(t => t.is_active);
      const inactiveTemplates = result.filter(t => !t.is_active);
      
      expect(activeTemplates).toHaveLength(4);
      expect(inactiveTemplates).toHaveLength(1);
      expect(inactiveTemplates[0].template_key).toBe('reminder');
    });

    it('should include all template data correctly', async () => {
      await createTestTemplates();
      
      const result = await getWhatsAppTemplates();
      const bookingTemplate = result.find(t => t.template_key === 'booking_confirmation');
      
      expect(bookingTemplate).toBeDefined();
      expect(bookingTemplate!.message_ar).toContain('{{customer_name}}');
      expect(bookingTemplate!.message_en).toContain('{{order_number}}');
      expect(bookingTemplate!.is_active).toBe(true);
    });
  });

  describe('getActiveWhatsAppTemplates', () => {
    it('should return empty array when no active templates exist', async () => {
      // Create only inactive template
      await db.insert(whatsappTemplatesTable)
        .values({
          template_key: 'inactive_test',
          message_ar: 'اختبار غير نشط',
          message_en: 'Inactive test',
          is_active: false
        })
        .execute();
      
      const result = await getActiveWhatsAppTemplates();
      
      expect(result).toHaveLength(0);
    });

    it('should return only active templates', async () => {
      await createTestTemplates();
      
      const result = await getActiveWhatsAppTemplates();
      
      expect(result).toHaveLength(4);
      expect(result.every(t => t.is_active)).toBe(true);
      expect(result.find(t => t.template_key === 'reminder')).toBeUndefined();
    });

    it('should include correct template keys for active templates', async () => {
      await createTestTemplates();
      
      const result = await getActiveWhatsAppTemplates();
      const templateKeys = result.map(t => t.template_key);
      
      expect(templateKeys).toContain('booking_confirmation');
      expect(templateKeys).toContain('on_the_way');
      expect(templateKeys).toContain('completed');
      expect(templateKeys).toContain('cancelled');
      expect(templateKeys).not.toContain('reminder');
    });
  });

  describe('getWhatsAppTemplate', () => {
    beforeEach(async () => {
      await createTestTemplates();
    });

    it('should return Arabic message for ar language', async () => {
      const result = await getWhatsAppTemplate('booking_confirmation', 'ar');
      
      expect(result).toBe('مرحباً {{customer_name}}، تم تأكيد حجزك رقم {{order_number}} لخدمة {{service_name}}');
    });

    it('should return English message for en language', async () => {
      const result = await getWhatsAppTemplate('booking_confirmation', 'en');
      
      expect(result).toBe('Hello {{customer_name}}, your booking #{{order_number}} for {{service_name}} has been confirmed');
    });

    it('should work with different template keys', async () => {
      const arabicResult = await getWhatsAppTemplate('on_the_way', 'ar');
      const englishResult = await getWhatsAppTemplate('on_the_way', 'en');
      
      expect(arabicResult).toBe('فريقنا في الطريق إليك لتقديم خدمة {{service_name}}');
      expect(englishResult).toBe('Our team is on the way to provide {{service_name}} service');
    });

    it('should throw error for non-existent template', async () => {
      await expect(getWhatsAppTemplate('non_existent', 'ar'))
        .rejects.toThrow(/Template not found/i);
    });

    it('should throw error for inactive template', async () => {
      await expect(getWhatsAppTemplate('reminder', 'ar'))
        .rejects.toThrow(/Template not found/i);
    });

    it('should work with completed template', async () => {
      const arabicResult = await getWhatsAppTemplate('completed', 'ar');
      const englishResult = await getWhatsAppTemplate('completed', 'en');
      
      expect(arabicResult).toContain('تم إكمال خدمة');
      expect(englishResult).toContain('completed successfully');
    });
  });

  describe('sendWhatsAppMessage', () => {
    beforeEach(async () => {
      await createTestTemplates();
    });

    it('should successfully send message with variables', async () => {
      const variables = {
        customer_name: 'Ahmed',
        order_number: 'ORD-001',
        service_name: 'Car Wash'
      };
      
      const result = await sendWhatsAppMessage(
        '+966501234567',
        'booking_confirmation',
        'ar',
        variables
      );
      
      expect(result).toBe(true);
    });

    it('should send message in English', async () => {
      const variables = {
        customer_name: 'John',
        order_number: 'ORD-002',
        service_name: 'Car Detailing'
      };
      
      const result = await sendWhatsAppMessage(
        '+1234567890',
        'booking_confirmation',
        'en',
        variables
      );
      
      expect(result).toBe(true);
    });

    it('should work with different templates', async () => {
      const variables = {
        service_name: 'Interior Cleaning'
      };
      
      const result = await sendWhatsAppMessage(
        '+966501234567',
        'on_the_way',
        'ar',
        variables
      );
      
      expect(result).toBe(true);
    });

    it('should handle template with multiple variables', async () => {
      const variables = {
        service_name: 'Full Service',
        scheduled_time: '2:00 PM'
      };
      
      // First activate the reminder template
      await db.update(whatsappTemplatesTable)
        .set({ is_active: true })
        .where(eq(whatsappTemplatesTable.template_key, 'reminder'))
        .execute();
      
      const result = await sendWhatsAppMessage(
        '+966501234567',
        'reminder',
        'en',
        variables
      );
      
      expect(result).toBe(true);
    });

    it('should throw error for non-existent template', async () => {
      const variables = { customer_name: 'Test' };
      
      await expect(sendWhatsAppMessage(
        '+966501234567',
        'non_existent',
        'ar',
        variables
      )).rejects.toThrow(/Template not found/i);
    });

    it('should work with empty variables', async () => {
      const result = await sendWhatsAppMessage(
        '+966501234567',
        'completed',
        'ar',
        {}
      );
      
      expect(result).toBe(true);
    });

    it('should handle variables with special characters', async () => {
      const variables = {
        customer_name: 'أحمد محمد',
        order_number: 'ORD-123',
        service_name: 'تنظيف شامل'
      };
      
      const result = await sendWhatsAppMessage(
        '+966501234567',
        'booking_confirmation',
        'ar',
        variables
      );
      
      expect(result).toBe(true);
    });
  });

  describe('database queries validation', () => {
    it('should save templates to database correctly', async () => {
      await createTestTemplates();
      
      const savedTemplates = await db.select()
        .from(whatsappTemplatesTable)
        .execute();
      
      expect(savedTemplates).toHaveLength(5);
      
      const bookingTemplate = savedTemplates.find(t => t.template_key === 'booking_confirmation');
      expect(bookingTemplate).toBeDefined();
      expect(bookingTemplate!.message_ar).toContain('مرحباً');
      expect(bookingTemplate!.is_active).toBe(true);
      expect(bookingTemplate!.created_at).toBeInstanceOf(Date);
    });

    it('should filter active templates correctly in database', async () => {
      await createTestTemplates();
      
      const activeTemplates = await db.select()
        .from(whatsappTemplatesTable)
        .where(eq(whatsappTemplatesTable.is_active, true))
        .execute();
      
      expect(activeTemplates).toHaveLength(4);
      expect(activeTemplates.every(t => t.is_active)).toBe(true);
    });
  });
});