export type Profile = {
  id: string;
  nickname: string;
  emoji_icon: string;
  created_at?: string;
  updated_at?: string;
};

export type GroupSummary = {
  id: string;
  name: string;
  owner_id: string;
  invite_code: string;
  role: "owner" | "member";
  status: "active" | "left";
};

export type GroupMember = {
  id: string;
  group_id: string;
  user_id: string;
  role: "owner" | "member";
  status: "active" | "left";
  joined_at: string;
  left_at: string | null;
  profile: Profile | null;
};

export type EntryImage = {
  id: string;
  entry_id: string;
  storage_path: string;
  sort_order: number;
  width: number | null;
  height: number | null;
  url?: string;
};

export type EntryComment = {
  id: string;
  entry_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author: Profile | null;
};

export type DiaryEntry = {
  id: string;
  group_id: string;
  author_id: string;
  entry_date: string;
  entry_month: number;
  entry_day: number;
  entry_year: number;
  content: string;
  mood_score: number;
  visibility: "group" | "private";
  created_at: string;
  updated_at: string;
  author: Profile | null;
  images: EntryImage[];
  comments: EntryComment[];
};
