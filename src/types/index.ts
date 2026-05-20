export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  email: string | null
  created_at: string
}

export interface Business {
  id: string
  owner_id: string
  name: string
  website_url: string | null
  primary_city: string | null
  province: string | null
  country: string | null
  autopilot_enabled: boolean
  risk_mode: 'balanced' | 'full_autopilot'
  gbp_connected: boolean
  gbp_account_id: string | null
  gbp_location_id: string | null
  gbp_location_name: string | null
  gbp_refresh_token_enc: string | null
  services: string | null
  created_at: string
  updated_at: string
}

export type BusinessSummary = Pick<Business, 'id' | 'name'>

export interface Review {
  id: string
  business_id: string
  google_review_id: string
  reviewer_name: string
  reviewer_photo_url: string | null
  rating: number
  comment: string | null
  reply_status: 'pending' | 'replied' | 'manual_required'
  reply_body: string | null
  replied_at: string | null
  reviewed_at: string
  created_at: string
}

export interface ContentItem {
  id: string
  business_id: string
  type: 'gbp_post' | 'review_reply' | 'blog' | 'photo_caption'
  status: 'draft' | 'approved' | 'published' | 'failed' | 'blocked'
  title: string | null
  body: string
  cta_type: string | null
  target_url: string | null
  review_id: string | null
  scheduled_for: string | null
  published_at: string | null
  external_id: string | null
  created_at: string
  updated_at: string
}

export interface SEOKeyword {
  id: string
  business_id: string
  keyword: string
  service: string | null
  city: string | null
  current_rank: number | null
  previous_rank: number | null
  priority: number
  status: 'active' | 'paused'
  last_checked_at: string | null
  created_at: string
}

export interface ActivityLog {
  id: string
  business_id: string
  action: string
  details: Record<string, unknown>
  created_at: string
}
