"use client";

import { useState } from "react";
import Link from "next/link";
import { EyeOff, MessageCircle, Pencil, Send, Trash2 } from "lucide-react";
import { addComment, deleteComment, deleteEntry } from "@/lib/data";
import { getMood } from "@/lib/mood";
import type { DiaryEntry } from "@/lib/types";

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function EntryCard({
  entry,
  currentUserId,
  onChanged,
  defaultCompact = false
}: {
  entry: DiaryEntry;
  currentUserId: string;
  onChanged: () => void | Promise<void>;
  defaultCompact?: boolean;
}) {
  const [expanded, setExpanded] = useState(
    defaultCompact ? false : entry.content.length <= 120
  );
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const mood = getMood(entry.mood_score);
  const isAuthor = entry.author_id === currentUserId;
  const firstImage = entry.images.find((image) => image.url);
  const canToggle = defaultCompact || entry.content.length > 120;
  const compactPreview =
    entry.content.length > 82 ? `${entry.content.slice(0, 82)}...` : entry.content;
  const preview =
    entry.content.length > 120 && !expanded
      ? `${entry.content.slice(0, 120)}...`
      : entry.content;

  async function handleDeleteEntry() {
    if (!window.confirm("确定删除这篇日记吗？")) {
      return;
    }
    setBusy(true);
    try {
      await deleteEntry(entry);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleAddComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!comment.trim()) {
      return;
    }
    setBusy(true);
    try {
      await addComment(entry.id, currentUserId, comment);
      setComment("");
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    setBusy(true);
    try {
      await deleteComment(commentId);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (defaultCompact && !expanded) {
    return (
      <article className="rounded-lg border border-mist bg-white p-3 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-paper text-2xl">
            {entry.author?.emoji_icon ?? "🙂"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate font-semibold">
                {entry.author?.nickname ?? "成员"}
              </h3>
              <span className="text-lg" title={mood.label}>
                {mood.emoji}
              </span>
              {entry.visibility === "private" ? (
                <EyeOff size={14} className="text-ink/45" aria-label="私密" />
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-ink/50">
              更新于 {formatTime(entry.updated_at)}
            </p>
          </div>
          {isAuthor ? (
            <Link
              href={`/write/${entry.id}`}
              aria-label="编辑日记"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-mist text-ink/70"
            >
              <Pencil size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className={`mt-3 flex gap-3 ${firstImage ? "items-stretch" : ""}`}>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6">
              {compactPreview}
            </p>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="mt-2 text-sm font-medium text-leaf"
            >
              展开
            </button>
          </div>
          {firstImage?.url ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-paper"
              aria-label="展开日记"
            >
              <img
                src={firstImage.url}
                alt="日记图片"
                className="h-full w-full object-cover"
              />
            </button>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <article className="rounded-lg border border-mist bg-white p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-paper text-2xl">
          {entry.author?.emoji_icon ?? "🙂"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold">
              {entry.author?.nickname ?? "成员"}
            </h3>
            <span className="text-xl" title={mood.label}>
              {mood.emoji}
            </span>
            {entry.visibility === "private" ? (
              <EyeOff size={15} className="text-ink/45" aria-label="私密" />
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-ink/50">更新于 {formatTime(entry.updated_at)}</p>
        </div>
        {isAuthor ? (
          <div className="flex shrink-0 gap-1">
            <Link
              href={`/write/${entry.id}`}
              aria-label="编辑日记"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-mist text-ink/70"
            >
              <Pencil size={17} aria-hidden="true" />
            </Link>
            <button
              type="button"
              aria-label="删除日记"
              disabled={busy}
              onClick={handleDeleteEntry}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-mist text-coral disabled:opacity-50"
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{preview}</p>
      {canToggle ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-2 text-sm font-medium text-leaf"
        >
          {expanded ? "收起" : "展开"}
        </button>
      ) : null}

      {entry.images.length > 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {entry.images.map((image) =>
            image.url ? (
              <a
                key={image.id}
                href={image.url}
                target="_blank"
                rel="noreferrer"
                className="aspect-square overflow-hidden rounded-lg bg-paper"
              >
                <img
                  src={image.url}
                  alt="日记图片"
                  className="h-full w-full object-cover"
                />
              </a>
            ) : null
          )}
        </div>
      ) : null}

      {entry.visibility === "group" ? (
        <div className="mt-4 border-t border-mist pt-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-ink/55">
            <MessageCircle size={15} aria-hidden="true" />
            评论
          </div>
          <div className="space-y-2">
            {entry.comments.map((item) => (
              <div key={item.id} className="flex items-start gap-2 text-sm">
                <span className="mt-0.5 text-base">{item.author?.emoji_icon ?? "🙂"}</span>
                <div className="min-w-0 flex-1">
                  <span className="font-medium">{item.author?.nickname ?? "成员"}</span>
                  <span className="ml-2 break-words text-ink/75">{item.content}</span>
                </div>
                {item.author_id === currentUserId ? (
                  <button
                    type="button"
                    aria-label="删除评论"
                    disabled={busy}
                    onClick={() => handleDeleteComment(item.id)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-coral disabled:opacity-50"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          <form onSubmit={handleAddComment} className="mt-3 flex gap-2">
            <input
              value={comment}
              onChange={(event) => setComment(event.target.value.slice(0, 100))}
              maxLength={100}
              placeholder="写评论"
              className="h-10 min-w-0 flex-1 rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
            />
            <button
              type="submit"
              aria-label="发送评论"
              disabled={busy || !comment.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink text-white disabled:opacity-40"
            >
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
