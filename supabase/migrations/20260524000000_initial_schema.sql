create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.generate_invite_code()
returns text
language sql
volatile
set search_path = public, extensions
as $$
  select lower(encode(gen_random_bytes(8), 'hex'));
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 40),
  emoji_icon text not null default '🙂' check (char_length(emoji_icon) between 1 and 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  invite_code text not null unique default public.generate_invite_code(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  status text not null default 'active' check (status in ('active', 'left')),
  joined_at timestamptz not null default now(),
  left_at timestamptz
);

create unique index if not exists group_members_one_active
on public.group_members(group_id, user_id)
where status = 'active';

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  entry_date date not null,
  entry_month integer not null check (entry_month between 1 and 12),
  entry_day integer not null check (entry_day between 1 and 31),
  entry_year integer not null check (entry_year between 1900 and 3000),
  content text not null check (char_length(content) between 1 and 1000),
  mood_score integer not null check (mood_score between 1 and 5),
  visibility text not null default 'group' check (visibility in ('group', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(group_id, author_id, entry_date)
);

create table if not exists public.entry_images (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.diary_entries(id) on delete cascade,
  storage_path text not null,
  sort_order integer not null check (sort_order between 0 and 2),
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  unique(entry_id, sort_order)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.diary_entries(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 100),
  created_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists groups_set_updated_at on public.groups;
create trigger groups_set_updated_at
before update on public.groups
for each row execute function public.set_updated_at();

drop trigger if exists diary_entries_set_updated_at on public.diary_entries;
create trigger diary_entries_set_updated_at
before update on public.diary_entries
for each row execute function public.set_updated_at();

create or replace function public.enforce_group_member_limit()
returns trigger
language plpgsql
as $$
declare
  active_count integer;
begin
  if new.status = 'active' then
    select count(*) into active_count
    from public.group_members
    where group_id = new.group_id
      and status = 'active'
      and (tg_op <> 'UPDATE' or id <> new.id);

    if active_count >= 5 then
      raise exception 'group member limit reached';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists group_members_limit on public.group_members;
create trigger group_members_limit
before insert or update on public.group_members
for each row execute function public.enforce_group_member_limit();

create or replace function public.enforce_entry_image_limit()
returns trigger
language plpgsql
as $$
declare
  image_count integer;
begin
  select count(*) into image_count
  from public.entry_images
  where entry_id = new.entry_id
    and (tg_op <> 'UPDATE' or id <> new.id);

  if image_count >= 3 then
    raise exception 'entry image limit reached';
  end if;

  return new;
end;
$$;

drop trigger if exists entry_images_limit on public.entry_images;
create trigger entry_images_limit
before insert or update on public.entry_images
for each row execute function public.enforce_entry_image_limit();

create or replace function public.is_active_group_member(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.is_group_owner(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.groups
    where id = target_group_id
      and owner_id = auth.uid()
      and public.is_active_group_member(target_group_id)
  );
$$;

create or replace function public.can_view_profile(target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_profile_id = auth.uid()
    or exists (
      select 1
      from public.group_members viewer
      join public.group_members target
        on target.group_id = viewer.group_id
      where viewer.user_id = auth.uid()
        and viewer.status = 'active'
        and target.user_id = target_profile_id
    );
$$;

create or replace function public.create_group(group_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_group_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if char_length(trim(group_name)) < 1 then
    raise exception 'group name is required';
  end if;

  insert into public.groups(name, owner_id)
  values (left(trim(group_name), 60), auth.uid())
  returning id into new_group_id;

  insert into public.group_members(group_id, user_id, role, status)
  values (new_group_id, auth.uid(), 'owner', 'active');

  return new_group_id;
end;
$$;

create or replace function public.join_group_by_invite(invite text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_group_id uuid;
  existing_member_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select id into target_group_id
  from public.groups
  where invite_code = trim(invite);

  if target_group_id is null then
    raise exception 'invalid invitation';
  end if;

  if exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
      and status = 'active'
  ) then
    return target_group_id;
  end if;

  select id into existing_member_id
  from public.group_members
  where group_id = target_group_id
    and user_id = auth.uid()
  order by joined_at desc
  limit 1;

  if existing_member_id is not null then
    update public.group_members
    set status = 'active',
        left_at = null,
        joined_at = now()
    where id = existing_member_id;
  else
    insert into public.group_members(group_id, user_id, role, status)
    values (target_group_id, auth.uid(), 'member', 'active');
  end if;

  return target_group_id;
end;
$$;

create or replace function public.reset_group_invite(target_group_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  new_code text;
begin
  if not public.is_group_owner(target_group_id) then
    raise exception 'only owner can reset invitation';
  end if;

  new_code := public.generate_invite_code();

  update public.groups
  set invite_code = new_code
  where id = target_group_id;

  return new_code;
end;
$$;

create or replace function public.leave_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  active_count integer;
  caller_is_owner boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select count(*) into active_count
  from public.group_members
  where group_id = target_group_id
    and status = 'active';

  select exists (
    select 1
    from public.groups
    where id = target_group_id
      and owner_id = auth.uid()
  ) into caller_is_owner;

  if caller_is_owner and active_count > 1 then
    raise exception 'owner cannot leave while other active members remain';
  end if;

  update public.group_members
  set status = 'left',
      left_at = now()
  where group_id = target_group_id
    and user_id = auth.uid()
    and status = 'active';
end;
$$;

grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group_by_invite(text) to authenticated;
grant execute on function public.reset_group_invite(uuid) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.is_active_group_member(uuid) to authenticated;
grant execute on function public.is_group_owner(uuid) to authenticated;
grant execute on function public.can_view_profile(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.diary_entries enable row level security;
alter table public.entry_images enable row level security;
alter table public.comments enable row level security;

drop policy if exists "profiles are visible to self and group peers" on public.profiles;
create policy "profiles are visible to self and group peers"
on public.profiles for select
to authenticated
using (public.can_view_profile(id));

drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile"
on public.profiles for insert
to authenticated
with check (id = auth.uid());

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "active members can view groups" on public.groups;
create policy "active members can view groups"
on public.groups for select
to authenticated
using (public.is_active_group_member(id));

drop policy if exists "owners can update groups" on public.groups;
create policy "owners can update groups"
on public.groups for update
to authenticated
using (public.is_group_owner(id))
with check (public.is_group_owner(id));

drop policy if exists "active members can view memberships" on public.group_members;
create policy "active members can view memberships"
on public.group_members for select
to authenticated
using (public.is_active_group_member(group_id));

drop policy if exists "visible entries can be read" on public.diary_entries;
create policy "visible entries can be read"
on public.diary_entries for select
to authenticated
using (
  author_id = auth.uid()
  or (visibility = 'group' and public.is_active_group_member(group_id))
);

drop policy if exists "active members insert own entries" on public.diary_entries;
create policy "active members insert own entries"
on public.diary_entries for insert
to authenticated
with check (author_id = auth.uid() and public.is_active_group_member(group_id));

drop policy if exists "authors update own entries" on public.diary_entries;
create policy "authors update own entries"
on public.diary_entries for update
to authenticated
using (author_id = auth.uid())
with check (author_id = auth.uid());

drop policy if exists "authors delete own entries" on public.diary_entries;
create policy "authors delete own entries"
on public.diary_entries for delete
to authenticated
using (author_id = auth.uid());

drop policy if exists "visible entry images can be read" on public.entry_images;
create policy "visible entry images can be read"
on public.entry_images for select
to authenticated
using (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = entry_images.entry_id
      and (
        entry.author_id = auth.uid()
        or (entry.visibility = 'group' and public.is_active_group_member(entry.group_id))
      )
  )
);

drop policy if exists "authors insert own entry images" on public.entry_images;
create policy "authors insert own entry images"
on public.entry_images for insert
to authenticated
with check (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = entry_images.entry_id
      and entry.author_id = auth.uid()
  )
);

drop policy if exists "authors update own entry images" on public.entry_images;
create policy "authors update own entry images"
on public.entry_images for update
to authenticated
using (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = entry_images.entry_id
      and entry.author_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = entry_images.entry_id
      and entry.author_id = auth.uid()
  )
);

drop policy if exists "authors delete own entry images" on public.entry_images;
create policy "authors delete own entry images"
on public.entry_images for delete
to authenticated
using (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = entry_images.entry_id
      and entry.author_id = auth.uid()
  )
);

drop policy if exists "visible comments can be read" on public.comments;
create policy "visible comments can be read"
on public.comments for select
to authenticated
using (
  exists (
    select 1
    from public.diary_entries entry
    where entry.id = comments.entry_id
      and (
        entry.author_id = auth.uid()
        or (entry.visibility = 'group' and public.is_active_group_member(entry.group_id))
      )
  )
);

drop policy if exists "active members comment on group entries" on public.comments;
create policy "active members comment on group entries"
on public.comments for insert
to authenticated
with check (
  author_id = auth.uid()
  and exists (
    select 1
    from public.diary_entries entry
    where entry.id = comments.entry_id
      and entry.visibility = 'group'
      and public.is_active_group_member(entry.group_id)
  )
);

drop policy if exists "authors delete own comments" on public.comments;
create policy "authors delete own comments"
on public.comments for delete
to authenticated
using (author_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('diary-images', 'diary-images', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = 1048576,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "diary image owners can upload" on storage.objects;
create policy "diary image owners can upload"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'diary-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "visible diary images can be read" on storage.objects;
create policy "visible diary images can be read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'diary-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.entry_images image
      join public.diary_entries entry on entry.id = image.entry_id
      where image.storage_path = storage.objects.name
        and (
          entry.author_id = auth.uid()
          or (entry.visibility = 'group' and public.is_active_group_member(entry.group_id))
        )
    )
  )
);

drop policy if exists "diary image owners can update" on storage.objects;
create policy "diary image owners can update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'diary-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'diary-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "diary image owners can delete" on storage.objects;
create policy "diary image owners can delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'diary-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
