# Five-Year Group Diary MVP Spec

## 1. Product Positioning

A mobile-first web app for small private groups to keep a shared five-year diary.

The core experience is:

- Each user can join multiple private groups.
- Each group has up to 5 members.
- Each member can write one diary entry per group per local calendar day.
- Entries support text, mood score, and up to 3 compressed images.
- Group members can browse today's entries, date-based historical entries, and member-based historical entries.

The first release targets small-scale friends/family testing, prioritizing low development cost and ease of use over production-grade operations.

## 2. Platform And Tech Stack

- Platform: mobile-first web app.
- Frontend/backend framework: Next.js.
- Backend service: Supabase.
- Authentication: email + password.
- Database: Supabase PostgreSQL.
- File storage: Supabase Storage.
- Deployment target: Vercel + Supabase.

## 3. MVP Principles

- Private by default at the group level.
- Simple enough for long-term daily use.
- One day, one entry, editable at any time.
- Five-year diary structure is primary; social feed behavior is secondary.
- Avoid features that create moderation, notification, or operational complexity.

## 4. Core Product Rules

### Groups

- A user can join multiple groups.
- Each group supports up to 5 members.
- Groups are private and invitation-only.
- Group creator is the group owner.
- MVP owner permissions:
  - Rename group.
  - Reset invitation link.
- MVP does not support owner removing other members.
- Members can leave a group voluntarily.

### Invitation

- Group owner can generate an invitation link.
- Opening the invitation link joins the group directly after login/sign-up.
- Owner can reset the invitation link.
- MVP does not require approval flow.

### Member Profile

- Each user has:
  - Nickname.
  - One global emoji icon.
- No avatar upload in MVP.
- Email is used for login and is not displayed as profile information.

### Diary Entry

- One user can create at most one entry per group per local calendar day.
- Entries can be edited at any time.
- No visible edit history in MVP.
- Store current content and `updated_at`.
- Text is required.
- Text limit: 1000 characters.
- Mood score is required.
- Mood score range: 1-5.
- Each mood score maps to a fixed emoji.
- Images are optional.
- Maximum 3 images per entry.
- Images are compressed on the frontend before upload.
- Only compressed images are stored; original images are not retained.

### Entry Visibility

- Each entry can be:
  - Group-visible.
  - Private to author.
- Default visibility is group-visible.
- Group-visible entries can be seen by current group members.
- Private entries can only be seen by the author.

### Comments

- Each group-visible diary entry supports one-level comments.
- No nested replies.
- Comments follow entry visibility.
- Private entries do not need comments from others.
- Comment text limit: 100 characters.
- Comments can be deleted by their author.
- Comments cannot be edited in MVP.

### Delete Rules

- Users can delete their own diary entries.
- Users can delete their own comments.
- Group owner cannot delete other users' entries or comments.

### Leaving A Group

- A member can leave a group.
- After leaving, their historical group-visible entries remain visible to the group.
- The former member is shown as an exited member.
- Before leaving, the user can manually change entries to private if desired.

### Dates And Years

- "Today" is based on the user's local time zone.
- Store both:
  - Local diary date string: `YYYY-MM-DD`.
  - Timestamps: `created_at`, `updated_at`.
- Five-year view defaults to current year + previous 4 years.
- Data is not limited to five years; the UI simply emphasizes the latest five-year window.

## 5. MVP Navigation

### Primary Tabs / Areas

- Today
- Calendar
- Members
- Settings

## 6. Page Specs

### Today Page

Purpose: show the current group's entries for today.

Header:

- Today's date.
- Current group name.
- Group switcher.

Main content:

- One horizontal row per group member.
- Maximum 5 members per group, designed to fit as a compact list.
- Members with today's entry appear first.
- Written entries are sorted by latest `updated_at` descending.
- Members without today's entry appear below written entries.

Written member row:

- Member emoji icon.
- Member nickname.
- Mood emoji.
- Text preview.
- First image thumbnail if images exist.
- Updated time.
- Expand/collapse action when content is long.

Expanded state:

- Full text.
- Up to 3 images.
- Comments.
- Comment input.
- Entry actions if current user is author.

Unwritten member row:

- Member emoji icon.
- Member nickname.
- Quiet empty state text such as "No entry today".
- If the row belongs to current user, provide a low-friction write action.

### Write/Edit Entry Page

Fields:

- Mood score selector, required.
- Text area, required, 1000-character limit.
- Image picker, optional, maximum 3 compressed images.
- Visibility selector:
  - Group-visible.
  - Private.

Behavior:

- Local draft autosave.
- Draft clears after successful save.
- Editing an existing entry updates `updated_at`.

### Date Page

Purpose: show all group entries for the same month/day across years.

Example: opening May 22 shows entries for May 22 in current year and previous 4 years by default.

Content:

- Group context.
- Date selector.
- Year sections.
- Inside each year, show entries from group members for that month/day.
- Respect entry visibility.

### Member Date Page

Purpose: show one member's entries for the same month/day across years within a group.

Content:

- Member identity.
- Date selector.
- Current year + previous 4 years by default.
- Only that member's visible entries for the selected month/day.

### Calendar Page

Purpose: date-based browsing.

Content:

- Month view.
- Dates with records are marked.
- Selecting a date opens the Date Page.

### Members Page

Purpose: browse group members.

Content:

- Member list.
- Emoji icon.
- Nickname.
- Active/exited status.
- Tapping a member opens member-based browsing.

### Group Settings Page

For all members:

- View group name.
- View invitation state if allowed.
- Leave group.

For group owner:

- Rename group.
- Reset invitation link.
- Copy invitation link.

### Account Settings Page

Content:

- Edit nickname.
- Choose emoji icon.
- Sign out.

## 7. Data Model Draft

### `profiles`

Stores public user profile fields.

- `id`: UUID, primary key, references auth user id.
- `nickname`: text, required.
- `emoji_icon`: text, required.
- `created_at`: timestamp.
- `updated_at`: timestamp.

### `groups`

Stores diary groups.

- `id`: UUID, primary key.
- `name`: text, required.
- `owner_id`: UUID, references `profiles.id`.
- `invite_code`: text, unique.
- `created_at`: timestamp.
- `updated_at`: timestamp.

### `group_members`

Stores group membership.

- `id`: UUID, primary key.
- `group_id`: UUID, references `groups.id`.
- `user_id`: UUID, references `profiles.id`.
- `role`: enum/text, `owner` or `member`.
- `status`: enum/text, `active` or `left`.
- `joined_at`: timestamp.
- `left_at`: timestamp, nullable.

Constraints:

- Unique active membership per `group_id` + `user_id`.
- Active member count should not exceed 5.

### `diary_entries`

Stores diary entries.

- `id`: UUID, primary key.
- `group_id`: UUID, references `groups.id`.
- `author_id`: UUID, references `profiles.id`.
- `entry_date`: date or text `YYYY-MM-DD`, user's local diary date.
- `entry_month`: integer, 1-12.
- `entry_day`: integer, 1-31.
- `entry_year`: integer.
- `content`: text, required, max 1000 chars.
- `mood_score`: integer, required, 1-5.
- `visibility`: enum/text, `group` or `private`.
- `created_at`: timestamp.
- `updated_at`: timestamp.

Constraints:

- Unique entry per `group_id` + `author_id` + `entry_date`.

### `entry_images`

Stores compressed diary images.

- `id`: UUID, primary key.
- `entry_id`: UUID, references `diary_entries.id`.
- `storage_path`: text, required.
- `sort_order`: integer, required.
- `width`: integer, nullable.
- `height`: integer, nullable.
- `created_at`: timestamp.

Constraints:

- Maximum 3 images per entry.

### `comments`

Stores one-level comments.

- `id`: UUID, primary key.
- `entry_id`: UUID, references `diary_entries.id`.
- `author_id`: UUID, references `profiles.id`.
- `content`: text, required, max 100 chars.
- `created_at`: timestamp.

MVP does not include `updated_at` because comments cannot be edited.

## 8. Access Control Rules

### Group Access

- A user can see a group only if they are or were a member.
- Active members can see current group pages.
- Exited members' exact post-exit access should be decided before implementation; MVP can start with exited members losing group access after leaving.

### Entry Access

- Author can see their own entries.
- Active group members can see group-visible entries in their groups.
- Private entries are visible only to the author.

### Comment Access

- Comments are visible only when the parent entry is visible.
- Only active group members can comment on group-visible entries.
- Users can delete only their own comments.

### Owner Permissions

- Owner can rename group.
- Owner can reset invitation link.
- Owner cannot delete other users' entries or comments in MVP.

## 9. MVP Scope

Included:

- Email/password auth.
- Profile setup: nickname + emoji.
- Create group.
- Join group by invitation link.
- Switch groups.
- Today page.
- Write/edit/delete own diary entry.
- Mood score 1-5 with fixed emoji mapping.
- Upload up to 3 compressed images.
- Entry visibility: group/private.
- One-level comments.
- Delete own comments.
- Calendar month view with marked dates.
- Date-based five-year view.
- Member-based five-year view.
- Group owner rename/reset invite link.
- Member voluntary leave.
- Local draft autosave.

Not included in MVP:

- Native mobile app.
- WeChat mini program.
- Push/email reminders.
- Likes/reactions.
- Nested comment replies.
- Full-text search.
- Mood statistics.
- Export/backup.
- Admin moderation.
- Owner removing members.
- Comment editing.
- Visible entry edit history.
- Original image retention.

## 10. MVP Defaults Adopted For Implementation

The implementation uses these low-cost defaults for the previously open decisions:

- Exited members lose group access after leaving. Their historical group-visible entries remain visible to active group members.
- Mood emoji mapping:
  - 1: 😢 / 难过
  - 2: 🙁 / 低落
  - 3: 😐 / 平静
  - 4: 🙂 / 开心
  - 5: 🤩 / 很棒
- Invitation links do not expire automatically. Owners can reset the invitation code manually.
- Group ownership cannot be transferred in MVP. To avoid ownerless active groups, the owner cannot leave while other active members remain.
- Image compression target: maximum width 1600 px and maximum stored file size 1 MB. Images are uploaded as compressed JPEG files.
- MVP UI language is Chinese-only.
