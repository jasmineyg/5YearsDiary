"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clipboard,
  Link2,
  LogOut,
  Plus,
  RefreshCcw,
  Save,
  UserMinus
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import {
  createGroup,
  joinGroupByInvite,
  leaveGroup,
  renameGroup,
  resetGroupInvite,
  updateProfile
} from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase";

export default function SettingsPage() {
  const router = useRouter();
  const {
    activeGroup,
    groups,
    profile,
    user,
    refreshGroups,
    setActiveGroupId,
    setProfileState
  } = useApp();
  const [nickname, setNickname] = useState(profile.nickname);
  const [emoji, setEmoji] = useState(profile.emoji_icon);
  const [newGroupName, setNewGroupName] = useState("");
  const [inviteInput, setInviteInput] = useState("");
  const [groupName, setGroupName] = useState(activeGroup?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setNickname(profile.nickname);
    setEmoji(profile.emoji_icon);
  }, [profile]);

  useEffect(() => {
    setGroupName(activeGroup?.name ?? "");
  }, [activeGroup]);

  const inviteLink = useMemo(() => {
    if (!activeGroup || typeof window === "undefined") {
      return "";
    }
    return `${window.location.origin}/invite/${activeGroup.invite_code}`;
  }, [activeGroup]);

  const isOwner = activeGroup?.owner_id === user.id;

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      const nextProfile = {
        ...profile,
        nickname: nickname.trim().slice(0, 40),
        emoji_icon: emoji.trim().slice(0, 8) || "🙂"
      };
      await updateProfile(nextProfile);
      setProfileState(nextProfile);
    }, "资料已保存");
  }

  async function handleCreateGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      const groupId = await createGroup(newGroupName.trim());
      setNewGroupName("");
      await refreshGroups();
      setActiveGroupId(groupId);
    }, "小组已创建");
  }

  function parseInviteCode(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      return "";
    }

    try {
      const url = new URL(trimmed);
      const segments = url.pathname.split("/").filter(Boolean);
      return segments[segments.length - 1] ?? "";
    } catch {
      return trimmed.replace(/^\/?invite\//, "");
    }
  }

  async function handleJoinGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      const code = parseInviteCode(inviteInput);
      if (!code) {
        throw new Error("请输入邀请链接或邀请码");
      }

      const groupId = await joinGroupByInvite(code);
      setInviteInput("");
      await refreshGroups();
      setActiveGroupId(groupId);
    }, "已加入小组");
  }

  async function handleRenameGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeGroup) {
      return;
    }

    await run(async () => {
      await renameGroup(activeGroup.id, groupName.trim());
      await refreshGroups();
    }, "小组名称已更新");
  }

  async function handleResetInvite() {
    if (!activeGroup) {
      return;
    }

    await run(async () => {
      await resetGroupInvite(activeGroup.id);
      await refreshGroups();
    }, "邀请链接已重置");
  }

  async function handleCopyInvite() {
    if (!inviteLink) {
      return;
    }

    await run(async () => {
      await navigator.clipboard.writeText(inviteLink);
    }, "邀请链接已复制");
  }

  async function handleLeaveGroup() {
    if (!activeGroup || !window.confirm("确定退出当前小组吗？")) {
      return;
    }

    await run(async () => {
      await leaveGroup(activeGroup.id);
      await refreshGroups();
    }, "已退出小组");
  }

  async function handleSignOut() {
    await run(async () => {
      await getSupabaseClient()?.auth.signOut();
      router.push("/auth");
    }, "");
  }

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm text-ink/55">账号与小组</p>
        <h2 className="text-xl font-semibold">设置</h2>
      </div>

      {message ? <p className="rounded-lg bg-leaf/10 p-3 text-sm text-leaf">{message}</p> : null}
      {error ? <p className="rounded-lg bg-coral/10 p-3 text-sm text-coral">{error}</p> : null}

      <form
        onSubmit={handleSaveProfile}
        className="space-y-3 rounded-lg border border-mist bg-white p-4 shadow-soft"
      >
        <h3 className="font-semibold">个人资料</h3>
        <div className="grid grid-cols-[4.5rem_1fr] gap-3">
          <label>
            <span className="mb-1 block text-xs text-ink/55">Emoji</span>
            <input
              value={emoji}
              onChange={(event) => setEmoji(event.target.value.slice(0, 8))}
              className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-center text-2xl outline-none focus:border-leaf"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs text-ink/55">昵称</span>
            <input
              value={nickname}
              onChange={(event) => setNickname(event.target.value.slice(0, 40))}
              className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy || !nickname.trim()}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-medium text-white disabled:opacity-50"
        >
          <Save size={17} aria-hidden="true" />
          保存资料
        </button>
      </form>

      <form
        onSubmit={handleCreateGroup}
        className="space-y-3 rounded-lg border border-mist bg-white p-4 shadow-soft"
      >
        <h3 className="font-semibold">创建小组</h3>
        <input
          value={newGroupName}
          onChange={(event) => setNewGroupName(event.target.value.slice(0, 60))}
          placeholder="小组名称"
          className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
        />
        <button
          type="submit"
          disabled={busy || !newGroupName.trim()}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-leaf text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus size={17} aria-hidden="true" />
          创建
        </button>
      </form>

      <form
        onSubmit={handleJoinGroup}
        className="space-y-3 rounded-lg border border-mist bg-white p-4 shadow-soft"
      >
        <h3 className="font-semibold">加入小组</h3>
        <input
          value={inviteInput}
          onChange={(event) => setInviteInput(event.target.value)}
          placeholder="粘贴邀请链接或邀请码"
          className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
        />
        <button
          type="submit"
          disabled={busy || !inviteInput.trim()}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-honey text-sm font-medium text-white disabled:opacity-50"
        >
          <Link2 size={17} aria-hidden="true" />
          加入
        </button>
      </form>

      <div className="rounded-lg border border-mist bg-white p-4 shadow-soft">
        <h3 className="font-semibold">当前小组</h3>
        {activeGroup ? (
          <div className="mt-3 space-y-4">
            <div>
              <p className="text-sm text-ink/55">已加入 {groups.length} 个小组</p>
              <p className="mt-1 font-medium">{activeGroup.name}</p>
            </div>

            {isOwner ? (
              <form onSubmit={handleRenameGroup} className="space-y-2">
                <label className="block text-xs text-ink/55">小组名称</label>
                <div className="flex gap-2">
                  <input
                    value={groupName}
                    onChange={(event) => setGroupName(event.target.value.slice(0, 60))}
                    className="h-10 min-w-0 flex-1 rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
                  />
                  <button
                    type="submit"
                    aria-label="保存小组名称"
                    disabled={busy || !groupName.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink text-white disabled:opacity-50"
                  >
                    <Save size={17} aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : null}

            {isOwner ? (
              <div className="space-y-2">
                <label className="block text-xs text-ink/55">邀请链接</label>
                <div className="break-all rounded-lg bg-paper p-3 text-xs text-ink/65">
                  {inviteLink}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    disabled={busy}
                    className="flex h-10 items-center justify-center gap-2 rounded-lg border border-mist text-sm disabled:opacity-50"
                  >
                    <Clipboard size={16} aria-hidden="true" />
                    复制
                  </button>
                  <button
                    type="button"
                    onClick={handleResetInvite}
                    disabled={busy}
                    className="flex h-10 items-center justify-center gap-2 rounded-lg border border-mist text-sm disabled:opacity-50"
                  >
                    <RefreshCcw size={16} aria-hidden="true" />
                    重置
                  </button>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleLeaveGroup}
              disabled={busy}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-coral/30 text-sm text-coral disabled:opacity-50"
            >
              <UserMinus size={16} aria-hidden="true" />
              退出当前小组
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink/55">还没有加入任何小组。</p>
        )}
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-mist bg-white text-sm text-ink/70 disabled:opacity-50"
      >
        <LogOut size={17} aria-hidden="true" />
        退出登录
      </button>
    </section>
  );
}
