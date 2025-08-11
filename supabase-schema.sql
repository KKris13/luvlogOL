-- 创建恋爱日记应用的数据库表结构

-- 1. 情侣账号表
CREATE TABLE couples (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user1_profile JSONB NOT NULL,
  user2_profile JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. 日记表
CREATE TABLE diaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  date TIMESTAMP WITH TIME ZONE NOT NULL,
  mood TEXT,
  photos TEXT[] DEFAULT '{}',
  author_id TEXT NOT NULL, -- 'user1' 或 'user2'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 日记评论表
CREATE TABLE diary_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  diary_id UUID REFERENCES diaries(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author_id TEXT NOT NULL, -- 'user1' 或 'user2'
  reply JSONB, -- 回复内容 {content, author_id, created_at}
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. 媒体记录表
CREATE TABLE media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('movie', 'tv', 'book')),
  creator TEXT,
  rating INTEGER DEFAULT 5 CHECK (rating >= 1 AND rating <= 10),
  notes TEXT,
  viewers TEXT[] DEFAULT '{}', -- ['user1', 'user2']
  status TEXT DEFAULT 'want_to_watch' CHECK (status IN ('want_to_watch', 'watching', 'completed')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  want_to_watch_date DATE,
  start_date DATE,
  completed_date DATE,
  recorder_id TEXT NOT NULL, -- 'user1' 或 'user2'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. 愿望清单表
CREATE TABLE wishes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  completed BOOLEAN DEFAULT FALSE,
  completed_date TIMESTAMP WITH TIME ZONE,
  creator_id TEXT NOT NULL, -- 'user1' 或 'user2'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. 纪念日表
CREATE TABLE anniversaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT,
  photo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX idx_couples_auth_user_id ON couples(auth_user_id);
CREATE INDEX idx_diaries_couple_id ON diaries(couple_id);
CREATE INDEX idx_diaries_date ON diaries(date DESC);
CREATE INDEX idx_diary_comments_diary_id ON diary_comments(diary_id);
CREATE INDEX idx_media_couple_id ON media(couple_id);
CREATE INDEX idx_media_status ON media(status);
CREATE INDEX idx_wishes_couple_id ON wishes(couple_id);
CREATE INDEX idx_wishes_completed ON wishes(completed);
CREATE INDEX idx_anniversaries_couple_id ON anniversaries(couple_id);
CREATE INDEX idx_anniversaries_date ON anniversaries(date);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为所有表添加更新时间触发器
CREATE TRIGGER update_couples_updated_at BEFORE UPDATE ON couples FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_diaries_updated_at BEFORE UPDATE ON diaries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_diary_comments_updated_at BEFORE UPDATE ON diary_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_media_updated_at BEFORE UPDATE ON media FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_wishes_updated_at BEFORE UPDATE ON wishes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_anniversaries_updated_at BEFORE UPDATE ON anniversaries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 行级安全策略 (RLS)
ALTER TABLE couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE diaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE diary_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE anniversaries ENABLE ROW LEVEL SECURITY;

-- 情侣表策略
CREATE POLICY "Users can view their own couple data" ON couples
  FOR SELECT USING (auth_user_id = auth.uid());

CREATE POLICY "Users can update their own couple data" ON couples
  FOR UPDATE USING (auth_user_id = auth.uid());

CREATE POLICY "Users can insert their own couple data" ON couples
  FOR INSERT WITH CHECK (auth_user_id = auth.uid());

-- 日记表策略
CREATE POLICY "Users can view their couple's diaries" ON diaries
  FOR SELECT USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can insert diaries for their couple" ON diaries
  FOR INSERT WITH CHECK (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can update their couple's diaries" ON diaries
  FOR UPDATE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can delete their couple's diaries" ON diaries
  FOR DELETE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

-- 日记评论表策略
CREATE POLICY "Users can view comments on their couple's diaries" ON diary_comments
  FOR SELECT USING (
    diary_id IN (
      SELECT id FROM diaries WHERE couple_id IN (
        SELECT id FROM couples WHERE auth_user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert comments on their couple's diaries" ON diary_comments
  FOR INSERT WITH CHECK (
    diary_id IN (
      SELECT id FROM diaries WHERE couple_id IN (
        SELECT id FROM couples WHERE auth_user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update comments on their couple's diaries" ON diary_comments
  FOR UPDATE USING (
    diary_id IN (
      SELECT id FROM diaries WHERE couple_id IN (
        SELECT id FROM couples WHERE auth_user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete comments on their couple's diaries" ON diary_comments
  FOR DELETE USING (
    diary_id IN (
      SELECT id FROM diaries WHERE couple_id IN (
        SELECT id FROM couples WHERE auth_user_id = auth.uid()
      )
    )
  );

-- 媒体记录表策略
CREATE POLICY "Users can view their couple's media" ON media
  FOR SELECT USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can insert media for their couple" ON media
  FOR INSERT WITH CHECK (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can update their couple's media" ON media
  FOR UPDATE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can delete their couple's media" ON media
  FOR DELETE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

-- 愿望清单表策略
CREATE POLICY "Users can view their couple's wishes" ON wishes
  FOR SELECT USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can insert wishes for their couple" ON wishes
  FOR INSERT WITH CHECK (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can update their couple's wishes" ON wishes
  FOR UPDATE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can delete their couple's wishes" ON wishes
  FOR DELETE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

-- 纪念日表策略
CREATE POLICY "Users can view their couple's anniversaries" ON anniversaries
  FOR SELECT USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can insert anniversaries for their couple" ON anniversaries
  FOR INSERT WITH CHECK (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can update their couple's anniversaries" ON anniversaries
  FOR UPDATE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Users can delete their couple's anniversaries" ON anniversaries
  FOR DELETE USING (
    couple_id IN (SELECT id FROM couples WHERE auth_user_id = auth.uid())
  );