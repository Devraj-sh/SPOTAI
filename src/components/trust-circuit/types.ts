export interface Room {
  id: string;
  room_code: string;
  game_state: string;
  player_1_id: string | null;
  player_2_id: string | null;
  player_1_role: 'human_thinker' | 'ai_bot' | null;
  player_2_role: 'human_thinker' | 'ai_bot' | null;
  player_1_score: number;
  player_2_score: number;
  player_1_trust: number;
  player_2_trust: number;
  current_round: number;
  round_data: RoundData;
}

export interface RoundData {
  content_id?: number;
  p1_choice?: 'a' | 'b';
  p2_choice?: 'a' | 'b';
  p1_reason?: string;
  p2_reason?: string;
  p1_rating_of_p2?: 'correct' | 'incorrect';
  p2_rating_of_p1?: 'correct' | 'incorrect';
  p1_decision?: 'split' | 'steal';
  p2_decision?: 'split' | 'steal';
}

export interface ContentPair {
  id: number;
  round_type: string;
  content_a: string;
  content_b: string;
  human_content: 'a' | 'b';
  ai_content: 'a' | 'b';
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_role: 'human_thinker' | 'ai_bot';
  message: string;
  created_at: string;
}
