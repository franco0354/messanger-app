import { createClient } from "@/lib/supabase/client";

export const supabase = createClient();

export interface Profile {
  id: string;
  id_number: number;
  user_link: string;
  email?: string;
  username: string;
  profile_picture: string | null;
  is_online: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  message: string | null;
  image_url: string | null;
  video_url: string | null;
  created_at: string;
}
