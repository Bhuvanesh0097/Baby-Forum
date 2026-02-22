-- ============================================================
-- Reddit-Style Community Forum — SAFE Migration
-- Drops existing policies before recreating them
-- Run this in the Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text default '',
  bio text default '',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 2. POSTS
-- ============================================================
create table if not exists public.posts (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  content text default '',
  media_url text default '',
  media_type text default '',
  vote_score int default 0,
  comment_count int default 0,
  created_at timestamptz default now()
);

create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_posts_author on public.posts(author_id);
create index if not exists idx_posts_vote_score on public.posts(vote_score desc);

alter table public.posts enable row level security;

drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select using (true);

drop policy if exists "Authenticated users can create posts" on public.posts;
create policy "Authenticated users can create posts"
  on public.posts for insert with check (auth.uid() = author_id);

drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts"
  on public.posts for update using (auth.uid() = author_id);

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts for delete using (auth.uid() = author_id);

-- ============================================================
-- 3. COMMENTS
-- ============================================================
create table if not exists public.comments (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  content text not null,
  vote_score int default 0,
  created_at timestamptz default now()
);

create index if not exists idx_comments_post on public.comments(post_id);
create index if not exists idx_comments_parent on public.comments(parent_id);

alter table public.comments enable row level security;

drop policy if exists "Comments are viewable by everyone" on public.comments;
create policy "Comments are viewable by everyone"
  on public.comments for select using (true);

drop policy if exists "Authenticated users can create comments" on public.comments;
create policy "Authenticated users can create comments"
  on public.comments for insert with check (auth.uid() = author_id);

drop policy if exists "Users can update own comments" on public.comments;
create policy "Users can update own comments"
  on public.comments for update using (auth.uid() = author_id);

drop policy if exists "Users can delete own comments" on public.comments;
create policy "Users can delete own comments"
  on public.comments for delete using (auth.uid() = author_id);

-- Trigger: increment comment_count on posts
create or replace function public.update_comment_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = NEW.post_id;
    return NEW;
  elsif TG_OP = 'DELETE' then
    update public.posts set comment_count = comment_count - 1 where id = OLD.post_id;
    return OLD;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_comment_change on public.comments;
create trigger on_comment_change
  after insert or delete on public.comments
  for each row execute function public.update_comment_count();

-- ============================================================
-- 4. VOTES
-- ============================================================
create table if not exists public.votes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  value int not null check (value in (-1, 1)),
  created_at timestamptz default now(),
  constraint unique_post_vote unique (user_id, post_id),
  constraint unique_comment_vote unique (user_id, comment_id),
  constraint vote_target check (
    (post_id is not null and comment_id is null) or
    (post_id is null and comment_id is not null)
  )
);

create index if not exists idx_votes_post on public.votes(post_id);
create index if not exists idx_votes_comment on public.votes(comment_id);
create index if not exists idx_votes_user on public.votes(user_id);

alter table public.votes enable row level security;

drop policy if exists "Votes are viewable by everyone" on public.votes;
create policy "Votes are viewable by everyone"
  on public.votes for select using (true);

drop policy if exists "Authenticated users can vote" on public.votes;
create policy "Authenticated users can vote"
  on public.votes for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own votes" on public.votes;
create policy "Users can update own votes"
  on public.votes for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own votes" on public.votes;
create policy "Users can delete own votes"
  on public.votes for delete using (auth.uid() = user_id);

-- Function: atomically update vote scores
create or replace function public.handle_vote_change()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    if NEW.post_id is not null then
      update public.posts set vote_score = vote_score + NEW.value where id = NEW.post_id;
    else
      update public.comments set vote_score = vote_score + NEW.value where id = NEW.comment_id;
    end if;
    return NEW;
  elsif TG_OP = 'UPDATE' then
    if NEW.post_id is not null then
      update public.posts set vote_score = vote_score - OLD.value + NEW.value where id = NEW.post_id;
    else
      update public.comments set vote_score = vote_score - OLD.value + NEW.value where id = NEW.comment_id;
    end if;
    return NEW;
  elsif TG_OP = 'DELETE' then
    if OLD.post_id is not null then
      update public.posts set vote_score = vote_score - OLD.value where id = OLD.post_id;
    else
      update public.comments set vote_score = vote_score - OLD.value where id = OLD.comment_id;
    end if;
    return OLD;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_vote_change on public.votes;
create trigger on_vote_change
  after insert or update or delete on public.votes
  for each row execute function public.handle_vote_change();

-- ============================================================
-- 5. STORAGE BUCKET
-- ============================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can view media" on storage.objects;
create policy "Anyone can view media"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Authenticated users can upload media" on storage.objects;
create policy "Authenticated users can upload media"
  on storage.objects for insert
  with check (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "Users can delete own media" on storage.objects;
create policy "Users can delete own media"
  on storage.objects for delete
  using (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================
-- 6. BACKFILL: Create profiles for existing users who don't have one
-- ============================================================
insert into public.profiles (id, username)
select id, coalesce(raw_user_meta_data ->> 'username', split_part(email, '@', 1))
from auth.users
where id not in (select id from public.profiles)
on conflict (id) do nothing;
