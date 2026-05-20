-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles (auto-created on auth.users insert)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name TEXT,
  avatar_url TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Businesses
CREATE TABLE businesses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  website_url TEXT,
  primary_city TEXT DEFAULT 'Brantford',
  province TEXT DEFAULT 'Ontario',
  country TEXT DEFAULT 'Canada',
  autopilot_enabled BOOLEAN DEFAULT FALSE NOT NULL,
  risk_mode TEXT DEFAULT 'balanced' CHECK (risk_mode IN ('balanced', 'full_autopilot')),
  gbp_connected BOOLEAN DEFAULT FALSE NOT NULL,
  gbp_account_id TEXT,
  gbp_location_id TEXT,
  gbp_location_name TEXT,
  gbp_refresh_token_enc TEXT,
  services TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Reviews
CREATE TABLE reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  google_review_id TEXT UNIQUE NOT NULL,
  reviewer_name TEXT NOT NULL,
  reviewer_photo_url TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  reply_status TEXT DEFAULT 'pending' CHECK (reply_status IN ('pending', 'replied', 'manual_required')),
  reply_body TEXT,
  replied_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Content items
CREATE TABLE content_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('gbp_post', 'review_reply', 'blog', 'photo_caption')),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'published', 'failed', 'blocked')),
  title TEXT,
  body TEXT NOT NULL,
  cta_type TEXT,
  target_url TEXT,
  review_id UUID REFERENCES reviews(id) ON DELETE SET NULL,
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  external_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- SEO Keywords
CREATE TABLE seo_keywords (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  keyword TEXT NOT NULL,
  service TEXT,
  city TEXT,
  current_rank INTEGER,
  previous_rank INTEGER,
  priority INTEGER DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Activity log
CREATE TABLE activity_log (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Businesses policies
CREATE POLICY "businesses_select_own" ON businesses FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "businesses_insert_own" ON businesses FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "businesses_update_own" ON businesses FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "businesses_delete_own" ON businesses FOR DELETE USING (auth.uid() = owner_id);

-- Reviews policies
CREATE POLICY "reviews_select_own" ON reviews FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = reviews.business_id AND owner_id = auth.uid()));
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM businesses WHERE id = reviews.business_id AND owner_id = auth.uid()));
CREATE POLICY "reviews_update_own" ON reviews FOR UPDATE
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = reviews.business_id AND owner_id = auth.uid()));

-- Content items policies
CREATE POLICY "content_items_select_own" ON content_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = content_items.business_id AND owner_id = auth.uid()));
CREATE POLICY "content_items_insert_own" ON content_items FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM businesses WHERE id = content_items.business_id AND owner_id = auth.uid()));
CREATE POLICY "content_items_update_own" ON content_items FOR UPDATE
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = content_items.business_id AND owner_id = auth.uid()));
CREATE POLICY "content_items_delete_own" ON content_items FOR DELETE
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = content_items.business_id AND owner_id = auth.uid()));

-- SEO keywords policies
CREATE POLICY "seo_keywords_select_own" ON seo_keywords FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = seo_keywords.business_id AND owner_id = auth.uid()));
CREATE POLICY "seo_keywords_insert_own" ON seo_keywords FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM businesses WHERE id = seo_keywords.business_id AND owner_id = auth.uid()));
CREATE POLICY "seo_keywords_update_own" ON seo_keywords FOR UPDATE
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = seo_keywords.business_id AND owner_id = auth.uid()));
CREATE POLICY "seo_keywords_delete_own" ON seo_keywords FOR DELETE
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = seo_keywords.business_id AND owner_id = auth.uid()));

-- Activity log policies
CREATE POLICY "activity_log_select_own" ON activity_log FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses WHERE id = activity_log.business_id AND owner_id = auth.uid()));
CREATE POLICY "activity_log_insert_own" ON activity_log FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM businesses WHERE id = activity_log.business_id AND owner_id = auth.uid()));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, avatar_url, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_items_updated_at
  BEFORE UPDATE ON content_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
