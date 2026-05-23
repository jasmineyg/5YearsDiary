import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import type {
  DiaryEntry,
  EntryComment,
  EntryImage,
  GroupMember,
  GroupSummary,
  Profile
} from "@/lib/types";
import type { CompressedImage } from "@/lib/images";

const IMAGE_BUCKET = "diary-images";

function client() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 未配置");
  }
  return supabase;
}

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function ensureProfile(user: User, nickname?: string, emoji?: string) {
  const fallbackName = user.email?.split("@")[0] || "日记用户";
  const profile = {
    id: user.id,
    nickname: (nickname || user.user_metadata?.nickname || fallbackName).slice(0, 40),
    emoji_icon: (emoji || user.user_metadata?.emoji_icon || "🙂").slice(0, 8)
  };

  const { error } = await client().from("profiles").upsert(profile, {
    onConflict: "id"
  });
  throwIfError(error);
  return profile;
}

export async function fetchProfile(userId: string) {
  const { data, error } = await client()
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  throwIfError(error);
  return data as Profile | null;
}

export async function updateProfile(profile: Profile) {
  const { error } = await client()
    .from("profiles")
    .update({
      nickname: profile.nickname.slice(0, 40),
      emoji_icon: profile.emoji_icon.slice(0, 8)
    })
    .eq("id", profile.id);

  throwIfError(error);
}

export async function fetchGroups(userId: string) {
  const { data, error } = await client()
    .from("group_members")
    .select(
      "role,status,groups!inner(id,name,owner_id,invite_code,created_at,updated_at)"
    )
    .eq("user_id", userId)
    .eq("status", "active")
    .order("joined_at", { ascending: true });

  throwIfError(error);

  return ((data || []) as any[]).map((row) => ({
    ...row.groups,
    role: row.role,
    status: row.status
  })) as GroupSummary[];
}

export async function createGroup(name: string) {
  const { data, error } = await client().rpc("create_group", {
    group_name: name
  });
  throwIfError(error);
  return data as string;
}

export async function joinGroupByInvite(code: string) {
  const { data, error } = await client().rpc("join_group_by_invite", {
    invite: code
  });
  throwIfError(error);
  return data as string;
}

export async function resetGroupInvite(groupId: string) {
  const { data, error } = await client().rpc("reset_group_invite", {
    target_group_id: groupId
  });
  throwIfError(error);
  return data as string;
}

export async function leaveGroup(groupId: string) {
  const { error } = await client().rpc("leave_group", {
    target_group_id: groupId
  });
  throwIfError(error);
}

export async function renameGroup(groupId: string, name: string) {
  const { error } = await client()
    .from("groups")
    .update({ name: name.slice(0, 60) })
    .eq("id", groupId);

  throwIfError(error);
}

export async function fetchGroupMembers(groupId: string) {
  const { data, error } = await client()
    .from("group_members")
    .select(
      "id,group_id,user_id,role,status,joined_at,left_at,profile:profiles!group_members_user_id_fkey(id,nickname,emoji_icon)"
    )
    .eq("group_id", groupId)
    .order("status", { ascending: true })
    .order("joined_at", { ascending: true });

  throwIfError(error);
  return (data || []) as unknown as GroupMember[];
}

async function getSignedImageUrl(path: string) {
  const { data, error } = await client()
    .storage.from(IMAGE_BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error) {
    return undefined;
  }

  return data.signedUrl;
}

async function withSignedUrls(images: EntryImage[]) {
  return Promise.all(
    images
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(async (image) => ({
        ...image,
        url: await getSignedImageUrl(image.storage_path)
      }))
  );
}

async function mapEntry(row: any): Promise<DiaryEntry> {
  const images = await withSignedUrls((row.entry_images || []) as EntryImage[]);
  const comments = ((row.comments || []) as EntryComment[]).sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );

  return {
    ...row,
    author: row.author ?? null,
    images,
    comments
  } as DiaryEntry;
}

const entrySelect =
  "*,author:profiles!diary_entries_author_id_fkey(id,nickname,emoji_icon),entry_images(*),comments(*,author:profiles!comments_author_id_fkey(id,nickname,emoji_icon))";

export async function fetchEntriesForDate(groupId: string, entryDate: string) {
  const { data, error } = await client()
    .from("diary_entries")
    .select(entrySelect)
    .eq("group_id", groupId)
    .eq("entry_date", entryDate)
    .order("updated_at", { ascending: false });

  throwIfError(error);
  return Promise.all((data || []).map(mapEntry));
}

export async function fetchEntry(entryId: string) {
  const { data, error } = await client()
    .from("diary_entries")
    .select(entrySelect)
    .eq("id", entryId)
    .maybeSingle();

  throwIfError(error);
  return data ? mapEntry(data) : null;
}

export async function fetchMyEntryForDate(
  groupId: string,
  authorId: string,
  entryDate: string
) {
  const { data, error } = await client()
    .from("diary_entries")
    .select(entrySelect)
    .eq("group_id", groupId)
    .eq("author_id", authorId)
    .eq("entry_date", entryDate)
    .maybeSingle();

  throwIfError(error);
  return data ? mapEntry(data) : null;
}

export type SaveEntryInput = {
  entryId?: string;
  groupId: string;
  authorId: string;
  entryDate: string;
  entryYear: number;
  entryMonth: number;
  entryDay: number;
  content: string;
  moodScore: number;
  visibility: "group" | "private";
  replaceImages?: CompressedImage[] | null;
};

export async function saveEntry(input: SaveEntryInput) {
  const payload = {
    group_id: input.groupId,
    author_id: input.authorId,
    entry_date: input.entryDate,
    entry_year: input.entryYear,
    entry_month: input.entryMonth,
    entry_day: input.entryDay,
    content: input.content.trim().slice(0, 1000),
    mood_score: input.moodScore,
    visibility: input.visibility
  };

  const query = input.entryId
    ? client()
        .from("diary_entries")
        .update(payload)
        .eq("id", input.entryId)
        .select("id")
        .single()
    : client()
        .from("diary_entries")
        .upsert(payload, {
          onConflict: "group_id,author_id,entry_date"
        })
        .select("id")
        .single();

  const { data, error } = await query;
  throwIfError(error);
  if (!data) {
    throw new Error("保存失败");
  }

  const entryId = data.id as string;
  if (input.replaceImages) {
    await replaceEntryImages(entryId, input.authorId, input.replaceImages);
  }

  return entryId;
}

export async function replaceEntryImages(
  entryId: string,
  userId: string,
  images: CompressedImage[]
) {
  const { data: existing, error: existingError } = await client()
    .from("entry_images")
    .select("storage_path")
    .eq("entry_id", entryId);

  throwIfError(existingError);

  const existingPaths = ((existing || []) as { storage_path: string }[]).map(
    (image) => image.storage_path
  );

  if (existingPaths.length > 0) {
    await client().storage.from(IMAGE_BUCKET).remove(existingPaths);
  }

  const { error: deleteError } = await client()
    .from("entry_images")
    .delete()
    .eq("entry_id", entryId);
  throwIfError(deleteError);

  const rows = [];
  for (const [index, image] of images.entries()) {
    const path = `${userId}/${entryId}/${Date.now()}-${index}.jpg`;
    const { error: uploadError } = await client()
      .storage.from(IMAGE_BUCKET)
      .upload(path, image.file, {
        contentType: image.file.type,
        upsert: true
      });
    throwIfError(uploadError);

    rows.push({
      entry_id: entryId,
      storage_path: path,
      sort_order: index,
      width: image.width,
      height: image.height
    });
  }

  if (rows.length > 0) {
    const { error } = await client().from("entry_images").insert(rows);
    throwIfError(error);
  }
}

export async function deleteEntry(entry: DiaryEntry) {
  const paths = entry.images.map((image) => image.storage_path);
  if (paths.length > 0) {
    await client().storage.from(IMAGE_BUCKET).remove(paths);
  }

  const { error } = await client().from("diary_entries").delete().eq("id", entry.id);
  throwIfError(error);
}

export async function addComment(entryId: string, authorId: string, content: string) {
  const { error } = await client().from("comments").insert({
    entry_id: entryId,
    author_id: authorId,
    content: content.trim().slice(0, 100)
  });
  throwIfError(error);
}

export async function deleteComment(commentId: string) {
  const { error } = await client().from("comments").delete().eq("id", commentId);
  throwIfError(error);
}

export async function fetchMarkedDates(groupId: string, start: string, end: string) {
  const { data, error } = await client()
    .from("diary_entries")
    .select("entry_date")
    .eq("group_id", groupId)
    .gte("entry_date", start)
    .lte("entry_date", end);

  throwIfError(error);
  return Array.from(new Set((data || []).map((row) => row.entry_date as string)));
}

export async function fetchEntriesForMonthDay(
  groupId: string,
  month: number,
  day: number,
  years: number[],
  authorId?: string
) {
  let query = client()
    .from("diary_entries")
    .select(entrySelect)
    .eq("group_id", groupId)
    .eq("entry_month", month)
    .eq("entry_day", day)
    .in("entry_year", years)
    .order("entry_year", { ascending: false })
    .order("updated_at", { ascending: false });

  if (authorId) {
    query = query.eq("author_id", authorId);
  }

  const { data, error } = await query;
  throwIfError(error);
  return Promise.all((data || []).map(mapEntry));
}
