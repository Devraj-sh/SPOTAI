-- Create rooms table for game sessions
CREATE TABLE public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT UNIQUE NOT NULL,
  game_state TEXT NOT NULL DEFAULT 'lobby',
  player_1_id TEXT,
  player_2_id TEXT,
  player_1_role TEXT,
  player_2_role TEXT,
  player_1_score INT DEFAULT 0,
  player_2_score INT DEFAULT 0,
  player_1_trust INT DEFAULT 100,
  player_2_trust INT DEFAULT 100,
  current_round INT DEFAULT 0,
  round_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create content_pairs table
CREATE TABLE public.content_pairs (
  id SERIAL PRIMARY KEY,
  round_type TEXT NOT NULL,
  content_a TEXT NOT NULL,
  content_b TEXT NOT NULL,
  human_content TEXT NOT NULL CHECK (human_content IN ('a', 'b')),
  ai_content TEXT NOT NULL CHECK (ai_content IN ('a', 'b'))
);

-- Create chat_messages table
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rooms (all players can view/update their rooms)
CREATE POLICY "Anyone can view rooms"
  ON public.rooms FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert rooms"
  ON public.rooms FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update rooms"
  ON public.rooms FOR UPDATE
  USING (true);

-- RLS Policies for content_pairs (public read)
CREATE POLICY "Anyone can view content"
  ON public.content_pairs FOR SELECT
  USING (true);

-- RLS Policies for chat_messages
CREATE POLICY "Anyone can view chat messages"
  ON public.chat_messages FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert chat messages"
  ON public.chat_messages FOR INSERT
  WITH CHECK (true);

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- Insert sample content pairs
INSERT INTO public.content_pairs (round_type, content_a, content_b, human_content, ai_content) VALUES
('text_story', 
 'I woke up this morning and my cat was sitting on my laptop keyboard. Again. She knows exactly what she''s doing - every time I try to work, there she is, sprawled across the keys with this smug look. I swear she times it perfectly.',
 'The morning commenced with an observation of feline behavior. The domesticated animal positioned itself upon the electronic device utilized for professional purposes. This occurrence appears to be a recurring pattern, suggesting a deliberate action on the part of the animal.',
 'a', 'b'),
 
('text_story',
 'Furthermore, it is important to note that the comprehensive analysis of the aforementioned topic reveals significant patterns. The data demonstrates clear correlations across multiple variables, indicating a robust framework for understanding these complex interactions.',
 'Look, I''m not saying I''m addicted to coffee, but I definitely have a "before coffee" personality and an "after coffee" personality. My coworkers can tell which one they''re dealing with from across the room. It''s fine. Everything''s fine.',
 'b', 'a'),
 
('image_face',
 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400',
 'a', 'b'),
 
('text_story',
 'As an AI language model, I must provide a comprehensive explanation of the various factors that contribute to this phenomenon. It is essential to consider multiple perspectives and analyze the data systematically to arrive at a well-rounded conclusion.',
 'Tried making sourdough for the first time. The starter bubbled over and made a mess everywhere. My kitchen smells like a brewery. But hey, the bread actually turned out pretty decent? I''m calling it a win despite the chaos.',
 'a', 'b'),
 
('text_story',
 'My neighbor keeps practicing trumpet at 6 AM. Every. Single. Day. I''ve gone through all the stages of grief. Now I''m at acceptance mixed with a weird appreciation for his dedication? Still wish he''d sleep in though.',
 'The occurrence of early morning musical practice by a residential neighbor presents interesting considerations. The consistent timing of such activities warrants examination from multiple analytical perspectives regarding community dynamics and personal schedules.',
 'a', 'b');