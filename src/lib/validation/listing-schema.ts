import { z } from 'zod';

const baseSubmissionSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(90),
  tagline: z.string().trim().min(10, 'Tagline must be at least 10 characters').max(140),
  description: z.string().trim().min(25, 'Description must be at least 25 characters').max(4000),
  website_url: z.string().trim().url('Enter a valid https:// URL'),
  logo_url: z.string().trim().url('Enter a valid logo URL').optional().or(z.literal('')),
  region: z.enum(['India', 'Global', 'Remote']),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(32))
    .min(1, 'Add at least 1 tag')
    .max(6, 'Maximum 6 tags'),
  contact_email: z.string().trim().email('Valid contact email is required'),
  upgrade_featured: z.boolean().default(false),
  featured_currency: z.enum(['INR', 'USD']).optional(),
  // Hidden honeypot field — must stay empty
  website_confirm: z.string().max(200).optional(),
});

const toolMetaSchema = z.object({
  pricing_tier: z.enum(['free', 'freemium', 'paid', 'open_source']),
  starting_price_usd: z.number().nonnegative().nullable().optional(),
  starting_price_inr: z.number().nonnegative().nullable().optional(),
  billing_cycle: z.enum(['monthly', 'yearly', 'one_time', 'usage']).optional(),
  platforms: z.array(z.enum(['web', 'api', 'ios', 'android', 'cli', 'desktop'])).min(1),
  ai_native: z.boolean().default(false),
  made_in_india: z.boolean().default(false),
});

const jobMetaSchema = z
  .object({
    company_name: z.string().trim().min(2).max(80),
    employment_type: z.enum(['full_time', 'contract', 'part_time', 'internship']),
    experience_level: z.enum(['junior', 'mid', 'senior', 'staff_principal']),
    location_city: z.string().trim().max(80).nullable().optional(),
    salary_min: z.number().nonnegative().nullable().optional(),
    salary_max: z.number().nonnegative().nullable().optional(),
    salary_currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
    salary_period: z.enum(['year', 'month']),
    visa_sponsorship: z.boolean().default(false),
    relocation_support: z.boolean().default(false),
    apply_url: z.string().trim().url('Enter a valid application URL'),
    expires_at: z.string().nullable().optional(),
  })
  .refine(
    (data) =>
      data.salary_min == null ||
      data.salary_max == null ||
      data.salary_max >= data.salary_min,
    {
      message: 'Maximum salary must be greater than or equal to minimum salary',
      path: ['salary_max'],
    }
  );

const agencyMetaSchema = z
  .object({
    hourly_rate_min: z.number().positive(),
    hourly_rate_max: z.number().positive(),
    rate_currency: z.enum(['USD', 'INR']),
    min_project_size: z.enum(['under_5k', '5k_25k', '25k_100k', '100k_plus']),
    team_size: z.enum(['1_10', '11_50', '51_200', '200_plus']),
    headquarters: z.string().trim().min(2).max(80),
    core_services: z.array(z.string().trim().min(1).max(40)).min(1).max(6),
    case_study_url: z.string().trim().url().optional().or(z.literal('')),
  })
  .refine((data) => data.hourly_rate_max >= data.hourly_rate_min, {
    message: 'Max hourly rate must be >= min hourly rate',
    path: ['hourly_rate_max'],
  });

export const submitListingSchema = z.discriminatedUnion('vertical', [
  baseSubmissionSchema.extend({
    vertical: z.literal('tool'),
    metadata: toolMetaSchema,
  }),
  baseSubmissionSchema.extend({
    vertical: z.literal('job'),
    metadata: jobMetaSchema,
  }),
  baseSubmissionSchema.extend({
    vertical: z.literal('agency'),
    metadata: agencyMetaSchema,
  }),
]);

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  preferred_vertical: z.enum(['all', 'tool', 'job', 'agency']).default('all'),
  // Hidden honeypot field — must stay empty
  company_fax: z.string().max(200).optional(),
});

export type SubmitListingInput = z.infer<typeof submitListingSchema>;
export type NewsletterInput = z.infer<typeof newsletterSchema>;
