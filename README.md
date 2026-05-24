# Five Years Diary / 五年日记

一个移动端优先的小组五年日记应用，使用 Next.js、TypeScript、Tailwind CSS 和 Supabase 构建。

A mobile-first five-year group diary app built with Next.js, TypeScript, Tailwind CSS, and Supabase.

这个项目面向小型私密小组。每个成员每天可以在每个小组写一篇日记，并通过“今天”“日历日期”“成员记录”等入口回看最近五年的内容。

The app is designed for small private groups. Each member can write one diary entry per group per local calendar day, then revisit entries by today, calendar date, or member across the latest five-year window.

## 功能 / Features

- 邮箱和密码登录，基于 Supabase Auth。
  Email/password authentication with Supabase Auth.
- 私密邀请制小组。
  Private invitation-only diary groups.
- 每个小组最多 5 名活跃成员。
  Up to 5 active members per group.
- 每个用户在每个小组每天最多一篇可编辑日记。
  One editable entry per user, group, and local date.
- 每篇日记支持心情、正文、可见范围和最多 3 张压缩图片。
  Mood score, text, visibility, and up to 3 compressed images per entry.
- 支持小组可见和仅自己可见。
  Group-visible and private entries.
- 小组可见日记支持一级评论。
  One-level comments on group-visible entries.
- 支持日历浏览和按成员浏览最近五年记录。
  Calendar and member-based five-year browsing.
- 小组拥有者可以重命名小组、重置邀请链接。
  Owner group rename and invitation reset.
- 成员可以主动退出小组。
  Member voluntary leave flow.

## 技术栈 / Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase Postgres, Auth, Row Level Security, and Storage
- Vitest
- GitHub Actions

## 本地启动 / Local Setup

1. 创建一个 Supabase 项目。
   Create a Supabase project.
2. 应用数据库 schema。
   Apply the database schema:
   - 推荐方式：运行 `supabase/migrations/20260524000000_initial_schema.sql`
     Preferred: run `supabase/migrations/20260524000000_initial_schema.sql`
   - 快速方式：把 `supabase/schema.sql` 粘贴到 Supabase SQL editor 执行
     Quick hosted setup: paste `supabase/schema.sql` into the Supabase SQL editor
3. 复制 `.env.local.example` 为 `.env.local`。
   Copy `.env.local.example` to `.env.local`.
4. 填入环境变量。
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. 安装依赖并启动应用。
   Install dependencies and start the app:

```bash
npm install
npm run dev
```

MVP 快速测试时，可以在 Supabase Auth 设置里关闭邮箱确认，或者手动确认测试用户。

For fast MVP testing, disable email confirmation in Supabase Auth settings or confirm test users manually.

## 验证 / Verification

推送代码前建议运行完整检查：

Run the full local verification path before pushing:

```bash
npm run verify
```

也可以单独运行：

Individual checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions 会运行同一组检查，配置位于 `.github/workflows/ci.yml`。

CI runs the same checks in `.github/workflows/ci.yml`.

## Supabase 说明 / Supabase Notes

数据库相关文件位于 `supabase/`。

The database module lives in `supabase/`.

- `schema.sql` 是单文件快速初始化脚本。
  `schema.sql` is the single-file bootstrap script.
- `migrations/20260524000000_initial_schema.sql` 是版本化 migration。
  `migrations/20260524000000_initial_schema.sql` is the versioned migration entry.
- `supabase/README.md` 说明数据库结构负责的范围。
  `supabase/README.md` describes the schema responsibilities.

schema 包含 profiles、groups、memberships、diary entries、entry images、comments 和私有 storage objects 的约束与 Row Level Security 策略。

The schema includes constraints and Row Level Security policies for profiles, groups, memberships, diary entries, entry images, comments, and private storage objects.

## 项目结构 / Project Structure

```text
app/          Next.js routes
components/   shared UI and app shell modules
lib/          domain helpers and Supabase data access
supabase/     schema, migrations, and database setup notes
tests/        Vitest unit tests
docs/         product and implementation notes
```

## 部署 / Deployment

推荐部署到 Vercel + Supabase。

The intended deployment target is Vercel + Supabase.

1. 创建 Supabase 项目并应用 migration。
   Create the Supabase project and apply the migration.
2. schema 会创建私有的 `diary-images` storage bucket。
   The schema creates the private `diary-images` storage bucket.
3. 在 Vercel 中添加两个 `NEXT_PUBLIC_SUPABASE_*` 环境变量。
   Add the two `NEXT_PUBLIC_SUPABASE_*` variables in Vercel.
4. 部署 Next.js 应用。
   Deploy the Next.js app.

## 产品范围 / Product Scope

MVP 范围记录在 `docs/mvp-spec.md`。

The MVP scope is documented in `docs/mvp-spec.md`.
