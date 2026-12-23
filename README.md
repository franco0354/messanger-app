# Chat App

> Calm, fast messaging for the people who matter.

A modern real-time messaging web application built with **Next.js 15**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Supabase** (Auth, Postgres, Realtime, and Storage).

---

## Features

- **Real-Time Messaging** — Instant message delivery, live typing indicators (Supabase Broadcast), online presence tracking (Supabase Presence), read receipts, and automatic reconnect resync.
- **Direct & Group Conversations** — Start 1-on-1 DMs or group chats (up to 50 members) with searchable user discovery, pinning, muting, archiving, and unread badges.
- **Rich Message Interactions** — Threaded replies, inline message editing, soft deletion, emoji reactions, cursor-based message pagination, and voice note playback UI.
- **Secure Attachments** — Upload up to 5 files per message (up to 25 MB each: images, videos, PDFs, Office docs, CSV/TXT, ZIP) with server-side magic-byte verification and 1-hour private signed URLs.
- **Authentication & Profiles** — Email/password sign-up & sign-in plus Google and Facebook OAuth, customizable display names, avatar uploads (up to 5 MB), and contact management.
- **Minimalist Design System** — Responsive two-pane desktop / single-pane mobile layout, `Inter` typography, WCAG AA contrast tokens, and flicker-free System / Light / Dark themes.
- **Interactive Preview Mode (`/preview`)** — Explore the full messaging UI locally with mock conversations, simulated replies, typing indicators, reactions, and voice notes—no Supabase setup required.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 15](https://nextjs.org) (App Router, Turbopack) |
| UI & Styling | [React 19](https://react.dev), [Tailwind CSS v4](https://tailwindcss.com), [Radix UI](https://www.radix-ui.com), [Lucide Icons](https://lucide.dev), [Sonner](https://sonner.emilkowal.ski) |
| Backend & Realtime | [Supabase](https://supabase.com) (`@supabase/supabase-js`, `@supabase/ssr`) |
| Validation | [Zod v4](https://zod.dev) |
| Language | TypeScript 5 |

---

## Getting Started

### Prerequisites

- **Node.js** 20 or later
- **npm** (or your preferred package manager)
- A **[Supabase](https://supabase.com)** project (optional if you only want to test `/preview`)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
# Optional: canonical production URL for OAuth callback host allowlisting
NEXT_PUBLIC_SITE_URL=https://your-app-domain.com
```

### 3. Configure Supabase (for full live mode)

Ensure your Supabase project has the following resources set up with appropriate Row Level Security (RLS) policies:

- **Tables**
  - `profiles` (`id`, `id_number`, `user_link`, `username`, `profile_picture`, `is_online`)
  - `friendships` (`id`, `user_id`, `friend_id`)
  - `conversations` (`id`, `is_group`, `name`, `avatar_url`, `last_message_at`, `created_at`, `updated_at`)
  - `conversation_participants` (`conversation_id`, `user_id`, `role`, `last_read_at`, `is_muted`, `is_pinned`, `is_archived`)
  - `messages` (`id`, `conversation_id`, `sender_id`, `content`, `reply_to_id`, `edited_at`, `deleted_at`, `created_at`)
  - `message_attachments` (`id`, `message_id`, `storage_path`, `url`, `type`, `mime_type`, `file_name`, `file_size`, `created_at`)
  - `message_reactions` (`id`, `message_id`, `user_id`, `emoji`, `created_at`)
- **RPC Functions**
  - `get_user_conversations(p_search, p_include_archived)`
  - `find_or_create_dm(p_other_user_id)`
  - `create_group_conversation(p_name, p_member_ids)`
- **Storage Buckets**
  - `chat-attachments` — Private bucket for message attachments (served via signed URLs)
  - `media` — Public bucket for user profile avatars
- **Realtime Publications**
  - Enable Postgres Changes on `messages`, `message_reactions`, `conversation_participants`, and `profiles`.
- **OAuth Providers (Optional)**
  - Enable **Google** and/or **Facebook** under **Supabase Dashboard → Authentication → Providers** and add `<your-origin>/auth/callback` as an allowed redirect URL.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to sign in, or visit [http://localhost:3000/preview](http://localhost:3000/preview) to try the interactive UI preview immediately.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server with Turbopack |
| `npm run build` | Build the production application |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint across the codebase |

---

## Project Structure

```text
src/
├── app/
│   ├── [dynamicId]/                # User profile & settings page + avatar uploader
│   ├── api/
│   │   ├── attachments/upload/     # Multipart upload with MIME & magic-byte validation
│   │   ├── conversations/          # List/create/update conversations, messages, read receipts
│   │   ├── messages/[messageId]/   # Edit/delete messages & toggle emoji reactions
│   │   └── users/search/           # Rate-limited user directory search
│   ├── auth/callback/              # OAuth PKCE code exchange with safe redirect checks
│   ├── components/                 # Auth screens (login, signup, OAuth), brand mark, navbar
│   ├── messages/                   # Authenticated 2-pane messenger routes
│   └── preview/                    # Standalone mock-data interactive UI preview
├── components/
│   ├── messenger/                  # Sidebar, chat thread, bubbles, composer, emoji picker, voice player
│   └── ui/                         # Reusable Radix-backed UI primitives (Avatar, BottomSheet, Dialog, etc.)
├── context/                        # ThemeProvider & UnreadProvider
├── hooks/                          # Conversation, message, and Supabase Realtime hooks
├── lib/
│   ├── design-tokens.ts            # Color, spacing, typography, radius, shadow & motion tokens
│   ├── messenger/                  # Types, Zod schemas, rate limiter, server helpers, mock data
│   └── supabase/                   # Browser, server, and middleware Supabase clients
└── middleware.ts                   # Supabase session refresh middleware
```

---

## API Routes

All `/api/*` endpoints require an authenticated Supabase session, verify conversation membership to prevent IDOR, validate payloads with Zod, and apply per-user rate limits where appropriate.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/conversations` | List conversations (supports `?q=` search and `?archived=true`) |
| `POST` | `/api/conversations` | Start a DM (`type: "dm"`) or create a group chat (`type: "group"`) |
| `GET` | `/api/conversations/[conversationId]` | Fetch conversation details and participants |
| `PATCH` | `/api/conversations/[conversationId]` | Update mute/pin/archive preferences or rename a group |
| `GET` | `/api/conversations/[conversationId]/messages` | Fetch paginated messages (`?cursor=&limit=`) with signed attachment URLs |
| `POST` | `/api/conversations/[conversationId]/messages` | Send a text message, reply, and/or attachments |
| `POST` | `/api/conversations/[conversationId]/read` | Update the current user's `last_read_at` timestamp |
| `PATCH` | `/api/messages/[messageId]` | Edit an existing message sent by the current user |
| `DELETE` | `/api/messages/[messageId]` | Soft-delete a message sent by the current user |
| `POST` | `/api/messages/[messageId]/reactions` | Toggle an emoji reaction on a message |
| `POST` | `/api/attachments/upload` | Validate and upload a file attachment to `chat-attachments` |
| `GET` | `/api/users/search` | Search user profiles by display name or handle (`?q=`) |
| `GET` | `/auth/callback` | Exchange OAuth authorization code for a Supabase session |

---

## Security Highlights

- **HTTP Security Headers** configured in `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- **Defense-in-Depth Authorization** — Explicit server-side `requireAuth()` and `requireParticipant()` checks paired with Supabase RLS.
- **Safe File Uploads** — Enforces size limits (25 MB), MIME allowlists, magic-byte signature validation, sanitized filenames, path traversal blocking, and 1-hour signed URLs.
- **Rate Limiting** — Per-user sliding window limits on message sends, edits/deletes, reactions, file uploads, conversation creation, and user searches.
- **Open Redirect Protection** — OAuth callback validates relative `next` paths and allowlists trusted production hosts.
