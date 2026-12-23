export type ParticipantRole = "owner" | "admin" | "member";

export type AttachmentType = "image" | "video" | "audio" | "file";

export type MessageDeliveryStatus =
  | "sending"
  | "sent"
  | "delivered"
  | "seen"
  | "failed";

export interface ParticipantProfile {
  user_id: string;
  role: ParticipantRole;
  last_read_at: string | null;
  username: string;
  email?: string;
  user_link: string;
  profile_picture: string | null;
  is_online: boolean;
}

export interface LastMessagePreview {
  id: string;
  sender_id: string;
  sender_name: string | null;
  content: string | null;
  deleted_at: string | null;
  created_at: string;
  attachment_count: number;
}

export interface ConversationSummary {
  id: string;
  is_group: boolean;
  name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
  role: ParticipantRole;
  last_read_at: string | null;
  is_muted: boolean;
  is_pinned: boolean;
  is_archived: boolean;
  participants: ParticipantProfile[];
  last_message: LastMessagePreview | null;
  unread_count: number;
}

export interface MessageAttachment {
  id: string;
  message_id: string;
  storage_path: string;
  url: string;
  type: AttachmentType;
  mime_type: string;
  file_name: string;
  file_size: number;
  duration_seconds?: number;
  waveform?: number[];
  created_at?: string;
}

export interface UploadedAttachmentPayload {
  storage_path: string;
  url: string;
  type: AttachmentType;
  mime_type: string;
  file_name: string;
  file_size: number;
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export interface ReplyPreview {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string | null;
  deleted_at: string | null;
}

export interface MessageItem {
  id: string;
  client_id?: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string | null;
  content: string | null;
  reply_to_id: string | null;
  reply_to: ReplyPreview | null;
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
  attachments: MessageAttachment[];
  reactions: MessageReaction[];
  status?: MessageDeliveryStatus;
  error?: string;
}

export interface MessagesPage {
  messages: MessageItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface TypingUser {
  userId: string;
  username: string;
  updatedAt: number;
}

export interface SearchUserResult {
  id: string;
  username: string;
  email?: string;
  user_link: string;
  profile_picture: string | null;
  is_online: boolean;
}
