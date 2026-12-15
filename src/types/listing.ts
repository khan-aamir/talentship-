export type ListingVertical = 'tool' | 'job' | 'agency';
export type ListingRegion = 'India' | 'Global' | 'Remote';
export type ListingStatus = 'pending' | 'approved' | 'rejected';
export type PaymentStatus = 'none' | 'pending' | 'paid';

export interface ToolMetadata {
  pricing_tier: 'free' | 'freemium' | 'paid' | 'open_source';
  starting_price_usd?: number | null;
  starting_price_inr?: number | null;
  billing_cycle?: 'monthly' | 'yearly' | 'one_time' | 'usage';
  platforms: ('web' | 'api' | 'ios' | 'android' | 'cli' | 'desktop')[];
  ai_native: boolean;
  made_in_india?: boolean;
}

export interface JobMetadata {
  company_name: string;
  employment_type: 'full_time' | 'contract' | 'part_time' | 'internship';
  experience_level: 'junior' | 'mid' | 'senior' | 'staff_principal';
  location_city?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  salary_period: 'year' | 'month';
  visa_sponsorship: boolean;
  relocation_support: boolean;
  apply_url: string;
  expires_at?: string | null;
}

export interface AgencyMetadata {
  hourly_rate_min: number;
  hourly_rate_max: number;
  rate_currency: 'USD' | 'INR';
  min_project_size: 'under_5k' | '5k_25k' | '25k_100k' | '100k_plus';
  team_size: '1_10' | '11_50' | '51_200' | '200_plus';
  headquarters: string;
  core_services: string[];
  case_study_url?: string | null;
}

export interface BaseListing {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  website_url: string;
  logo_url?: string | null;
  region: ListingRegion;
  tags: string[];
  is_verified: boolean;
  is_featured: boolean;
  featured_until?: string | null; // ISO timestamp; auto-expires after 30 days
  clicks_count: number;
  status: ListingStatus;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

export interface ToolListing extends BaseListing {
  vertical: 'tool';
  metadata: ToolMetadata;
}

export interface JobListing extends BaseListing {
  vertical: 'job';
  metadata: JobMetadata;
}

export interface AgencyListing extends BaseListing {
  vertical: 'agency';
  metadata: AgencyMetadata;
}

export type Listing = ToolListing | JobListing | AgencyListing;

export function isActiveFeatured(listing: Pick<BaseListing, 'is_featured' | 'featured_until'>): boolean {
  if (!listing.is_featured) return false;
  if (!listing.featured_until) return true;
  return new Date(listing.featured_until).getTime() > Date.now();
}

export const VERTICAL_CONFIG: Record<
  ListingVertical,
  {
    label: string;
    shortLabel: string;
    routePrefix: 'tools' | 'jobs' | 'agencies';
    ctaLabel: string;
    description: string;
  }
> = {
  tool: {
    label: 'AI & SaaS Tools',
    shortLabel: 'Tools',
    routePrefix: 'tools',
    ctaLabel: 'Visit Product',
    description: 'High-signal AI products, developer tools, and SaaS platforms built for India and global teams.',
  },
  job: {
    label: 'Tech & Relocation Jobs',
    shortLabel: 'Jobs',
    routePrefix: 'jobs',
    ctaLabel: 'Apply Now',
    description: 'Curated engineering, AI, and product roles with transparent compensation and relocation/visa support.',
  },
  agency: {
    label: 'Vetted B2B Agencies',
    shortLabel: 'Agencies',
    routePrefix: 'agencies',
    ctaLabel: 'Book Discovery',
    description: 'Vetted engineering studios, AI consultancies, and design partners with transparent rate bands.',
  },
};
