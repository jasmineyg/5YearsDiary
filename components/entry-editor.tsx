"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Save, Trash2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { EmptyState } from "@/components/empty-state";
import { MoodPicker } from "@/components/mood-picker";
import { fetchEntry, fetchMyEntryForDate, saveEntry } from "@/lib/data";
import { getLocalDateParts } from "@/lib/dates";
import { compressImages } from "@/lib/images";
import type { DiaryEntry } from "@/lib/types";

type Draft = {
  content: string;
  moodScore: number;
  visibility: "group" | "private";
};

export function EntryEditor({ entryId }: { entryId?: string }) {
  const router = useRouter();
  const { activeGroup, user } = useApp();
  const today = useMemo(() => getLocalDateParts(), []);
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [content, setContent] = useState("");
  const [moodScore, setMoodScore] = useState(3);
  const [visibility, setVisibility] = useState<"group" | "private">("group");
  const [files, setFiles] = useState<File[]>([]);
  const [replaceImages, setReplaceImages] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const draftKey = useMemo(() => {
    if (entryId) {
      return `five-years-diary:draft:entry:${entryId}`;
    }
    return activeGroup
      ? `five-years-diary:draft:${activeGroup.id}:${today.date}`
      : null;
  }, [activeGroup, entryId, today.date]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        let loadedEntry: DiaryEntry | null = null;
        if (entryId) {
          loadedEntry = await fetchEntry(entryId);
        } else if (activeGroup) {
          loadedEntry = await fetchMyEntryForDate(activeGroup.id, user.id, today.date);
        }

        if (!active) {
          return;
        }

        setEntry(loadedEntry);
        if (loadedEntry) {
          setContent(loadedEntry.content);
          setMoodScore(loadedEntry.mood_score);
          setVisibility(loadedEntry.visibility);
        } else if (draftKey) {
          const draft = localStorage.getItem(draftKey);
          if (draft) {
            const parsed = JSON.parse(draft) as Draft;
            setContent(parsed.content || "");
            setMoodScore(parsed.moodScore || 3);
            setVisibility(parsed.visibility || "group");
          }
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "加载失败");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [activeGroup, draftKey, entryId, today.date, user.id]);

  useEffect(() => {
    if (!draftKey || loading) {
      return;
    }

    const draft: Draft = { content, moodScore, visibility };
    localStorage.setItem(draftKey, JSON.stringify(draft));
  }, [content, draftKey, loading, moodScore, visibility]);

  function handleFiles(selectedFiles: FileList | null) {
    const nextFiles = Array.from(selectedFiles || []).slice(0, 3);
    setFiles(nextFiles);
    setReplaceImages(nextFiles.length > 0);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeGroup && !entry) {
      setError("请先创建或加入小组");
      return;
    }

    if (!content.trim()) {
      setError("日记内容不能为空");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const imagePayload = replaceImages ? await compressImages(files) : null;
      await saveEntry({
        entryId: entry?.id,
        groupId: entry?.group_id ?? activeGroup!.id,
        authorId: user.id,
        entryDate: entry?.entry_date ?? today.date,
        entryYear: entry?.entry_year ?? today.year,
        entryMonth: entry?.entry_month ?? today.month,
        entryDay: entry?.entry_day ?? today.day,
        content,
        moodScore,
        visibility,
        replaceImages: imagePayload
      });

      if (draftKey) {
        localStorage.removeItem(draftKey);
      }
      router.push("/today");
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  if (!activeGroup && !entry) {
    return (
      <EmptyState
        title="先创建或加入小组"
        body="日记需要写在小组里。你可以在设置页创建小组，再邀请成员加入。"
      />
    );
  }

  if (loading) {
    return <p className="py-8 text-center text-sm text-ink/55">加载编辑器...</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-medium">心情</p>
        <MoodPicker value={moodScore} onChange={setMoodScore} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="content" className="text-sm font-medium">
            日记
          </label>
          <span className="text-xs text-ink/45">{content.length}/1000</span>
        </div>
        <textarea
          id="content"
          value={content}
          onChange={(event) => setContent(event.target.value.slice(0, 1000))}
          maxLength={1000}
          rows={9}
          className="w-full resize-none rounded-lg border border-mist bg-white p-3 text-base leading-7 outline-none focus:border-leaf"
          placeholder="写下今天想留下的事"
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">图片</p>
        {entry?.images.length ? (
          <div className="mb-3 grid grid-cols-3 gap-2">
            {entry.images.map((image) =>
              image.url ? (
                <img
                  key={image.id}
                  src={image.url}
                  alt="现有日记图片"
                  className="aspect-square rounded-lg object-cover"
                />
              ) : null
            )}
          </div>
        ) : null}
        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-mist bg-white px-4 py-3 text-sm text-ink/70">
          <ImagePlus size={19} className="text-leaf" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            {files.length > 0 ? `已选择 ${files.length} 张图片` : "选择最多 3 张图片"}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => handleFiles(event.target.files)}
            className="sr-only"
          />
        </label>
        {entry?.images.length ? (
          <button
            type="button"
            onClick={() => {
              setFiles([]);
              setReplaceImages(true);
            }}
            className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg border border-mist px-3 text-sm text-coral"
          >
            <Trash2 size={15} aria-hidden="true" />
            移除现有图片
          </button>
        ) : null}
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">可见范围</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "group", label: "小组可见" },
            { value: "private", label: "仅自己可见" }
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setVisibility(option.value as "group" | "private")}
              className={`h-11 rounded-lg border text-sm ${
                visibility === option.value
                  ? "border-leaf bg-leaf text-white"
                  : "border-mist bg-white text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {error ? <p className="rounded-lg bg-coral/10 p-3 text-sm text-coral">{error}</p> : null}

      <button
        type="submit"
        disabled={saving}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-semibold text-white disabled:opacity-55"
      >
        <Save size={18} aria-hidden="true" />
        {saving ? "保存中..." : "保存日记"}
      </button>
    </form>
  );
}
