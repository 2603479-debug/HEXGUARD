"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Loader2, Lock, MessageSquare, RefreshCw, Send } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Room = {
  room_id: string;
  peer_name: string;
  peer_role: "client" | "lawyer";
  appointment_date: string | null;
  status: string;
  can_send: boolean;
};
type ChatMessage = { id: string; body: string; mine: boolean; created_at: string };
type ChatData = { messages: ChatMessage[]; has_older: boolean; can_send: boolean };
type LoadedChat = { room: string; cursor: string | null; data: ChatData };
type Draft = { room: string; text: string; nonce: string | null };

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString("en-PK", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi"
  }) : "Date not specified";

function safeSendError(message: string) {
  const permitted = [
    "Consultation chat is unavailable.",
    "Enter a message of 1 to 2000 characters.",
    "Message request conflict.",
    "Too many messages. Wait a minute before sending again.",
  ];
  return permitted.includes(message) ? message : "Message not confirmed. Retry the same message or refresh.";
}

export default function ConsultationChatPage() {
  const [supabase] = useState(() => createClient());
  const [userId, setUserId] = useState<string | null>(null);
  const identity = useRef<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [chat, setChat] = useState<LoadedChat | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [draft, setDraft] = useState<Draft>({ room: "", text: "", nonce: null });
  const [sending, setSending] = useState(false);
  const sendLock = useRef(false);
  const [sendError, setSendError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;
    function applyIdentity(next: string | null) {
      if (cancelled) return;
      if (next !== identity.current) {
        identity.current = next;
        setRooms([]);
        setSelected("");
        setChat(null);
        setDraft({ room: "", text: "", nonce: null });
        setHistory([]);
        setSendError("");
        setChatError("");
        setListError("");
        setRoomsLoading(true);
        setUserId(next);
      }
      setChecking(false);
    }
    void supabase.auth.getUser().then(({ data, error }) => {
      applyIdentity(error ? null : data.user?.id ?? null);
    }).catch(() => applyIdentity(null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // An identity change clears all locally displayed chat content.
      // Initial authorization is also checked with getUser above.
      if (event !== "INITIAL_SESSION") applyIdentity(session?.user.id ?? null);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let running = false;
    setRooms([]);
    setSelected("");
    setChat(null);
    setHistory([]);
    setDraft({ room: "", text: "", nonce: null });
    setRoomsLoading(true);
    // Authorization still comes from the database room list. A URL parameter
    // is only a selection hint and can never open an unauthorized room.
    const requestedRoom = new URLSearchParams(window.location.search).get("room") ?? "";
    let initialList = true;
    async function load() {
      if (cancelled || running || identity.current !== userId || document.hidden) return;
      running = true;
      try {
        const { data, error } = await supabase.rpc("hexguard_chat_list");
        if (cancelled || identity.current !== userId) return;
        if (error || !Array.isArray(data)) throw new Error("Could not load rooms.");
        const next = data as Room[];
        setRooms(next);
        setListError("");
        const preferredRoom = initialList ? requestedRoom : "";
        initialList = false;
        setSelected((previous) => {
          if (next.some((room) => room.room_id === previous)) return previous;
          if (preferredRoom && next.some((room) => room.room_id === preferredRoom)) return preferredRoom;
          return "";
        });
      } catch {
        if (!cancelled && identity.current === userId) {
          setRooms([]);
          setSelected("");
          setChat(null);
          setListError("Unable to load consultations. Verify your access and refresh.");
        }
      } finally {
        running = false;
        if (!cancelled && identity.current === userId) setRoomsLoading(false);
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 10000);
    function resume() { if (!document.hidden) void load(); }
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true; window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [supabase, userId]);

  const room = rooms.find((item) => item.room_id === selected);
  const activeId = room?.room_id ?? "";
  const cursor = history[history.length - 1] ?? null;
  const currentChat = chat && chat.room === activeId && chat.cursor === cursor ? chat.data : null;
  const text = draft.room === activeId ? draft.text : "";
  const canSend = Boolean(currentChat?.can_send && room?.can_send && !cursor && !chatError);
  const messageEnd = useRef<HTMLDivElement>(null);
  const lastMessage = currentChat ? currentChat.messages[currentChat.messages.length - 1]?.id : undefined;

  useEffect(() => {
    if (!userId || !activeId) return;
    let cancelled = false;
    let running = false;
    setChatLoading(true);
    setChatError("");
    async function load() {
      if (cancelled || running || identity.current !== userId || document.hidden) return;
      running = true;
      try {
        const { data, error } = await supabase.rpc("hexguard_chat_read", {
          p_room_id: activeId, p_before_id: cursor,
        });
        if (cancelled || identity.current !== userId) return;
        if (error || !data || !Array.isArray(data.messages)) {
          setChat(null);
          setChatError(error?.message === "Consultation chat is unavailable."
            ? "This consultation is no longer accessible."
            : "Unable to load messages. Refresh to retry.");
          return;
        }
        setChat({ room: activeId, cursor, data: data as ChatData });
        setChatError("");
      } catch {
        if (!cancelled && identity.current === userId) {
          setChat(null);
          setChatError("Unable to load messages. Refresh to retry.");
        }
      } finally {
        running = false;
        if (!cancelled && identity.current === userId) setChatLoading(false);
      }
    }
    void load();
    // Poll instead of exposing the private message tables to Realtime.
    const timer = window.setInterval(() => void load(), 5000);
    function resume() { if (!document.hidden) void load(); }
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true; window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [supabase, userId, activeId, cursor, refresh]);

  useEffect(() => {
    if (!cursor && lastMessage) messageEnd.current?.scrollIntoView({ block: "nearest" });
  }, [activeId, cursor, lastMessage]);

  function selectRoom(id: string) {
    if (sending) return;
    setSelected(id);
    setHistory([]);
    setChat(null);
    setChatError("");
    setSendError("");
    setDraft({ room: id, text: "", nonce: null });
  }

  async function sendMessage() {
    if (sendLock.current || !canSend || !activeId || !text.trim() || text.trim().length > 2000) return;
    const sendingUser = userId;
    sendLock.current = true;
    setSending(true);
    setSendError("");
    const nonce = draft.nonce ?? crypto.randomUUID();
    const body = text.trim();
    setDraft({ room: activeId, text, nonce });
    try {
      const { data, error } = await supabase.rpc("hexguard_chat_send", {
        p_room_id: activeId, p_body: body, p_client_message_id: nonce,
      });
      if (identity.current !== sendingUser) return;
      if (error || data?.success !== true) {
        throw new Error(safeSendError(error?.message ?? ""));
      }
      setDraft({ room: activeId, text: "", nonce: null });
      setRefresh((n) => n + 1);
    } catch (err) {
      if (identity.current !== sendingUser) return;
      setSendError(err instanceof Error ? safeSendError(err.message) : safeSendError(""));
      setRefresh((n) => n + 1);
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }

  if (checking) return (
    <main className="flex min-h-screen items-center justify-center bg-[#12060E] text-[#FDE68A]">
      <Loader2 className="animate-spin" size={25} /> <span className="ml-3">Checking access...</span>
    </main>
  );
  if (!userId) return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#12060E] px-5 text-[#F8FAFC]">
      <Lock className="text-[#FBBF24]" size={32} />
      <h1 className="text-xl font-bold">Sign in to Consultation Messages</h1>
      <Link href="/login" className="rounded-xl bg-[#FBBF24] px-5 py-3 font-bold text-[#12060E]">Sign in</Link>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#12060E] px-4 py-7 text-[#F8FAFC] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={rooms[0]?.peer_role === "client" ? "/lawyer-dashboard" : rooms.length ? "/dashboard" : "/"}
            className="inline-flex items-center gap-2 text-sm text-[#FDE68A] hover:underline"><ArrowLeft size={17} /> Back</Link>
          <button type="button" onClick={() => { if (activeId) setRefresh((v) => v + 1); else window.location.reload(); }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#FB923C]/30 px-3 py-2 text-xs text-[#FDE68A]"><RefreshCw size={15}/> Refresh</button>
        </div>
        <div className="flex items-center gap-3">
          <MessageSquare size={28} className="shrink-0 text-[#FBBF24]"/>
          <div><h1 className="text-2xl font-black">Consultation Messages</h1>
            <p className="mt-1 text-sm text-slate-300">Chat with your assigned consultation participant.</p></div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-[#FB923C]/25 bg-[#240B1A]/80 p-4">
            <h2 className="mb-3 font-bold text-[#FDE68A]">Your consultations</h2>
            {roomsLoading ? <p className="text-sm text-slate-300">Loading...</p> : listError ? <p role="alert" className="text-sm text-rose-200">{listError}</p> : !rooms.length ?
              <p className="text-sm leading-relaxed text-slate-300">No private chats yet. A consultation room becomes available when an administrator assigns a verified lawyer and opens the chat.</p> :
              <div className="max-h-[430px] space-y-2 overflow-y-auto">
                {rooms.map((item) => (
                  <button key={item.room_id} type="button" disabled={sending} onClick={() => selectRoom(item.room_id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${item.room_id === activeId ? "border-[#FBBF24]/60 bg-[#3D1028]" : "border-white/10 hover:bg-[#3D1028]/70"}`}>
                    <span className="block truncate text-sm font-bold">{item.peer_name || "Consultation participant"}</span>
                    <span className="mt-1 block text-xs capitalize text-slate-300">{item.peer_role} · {item.status}</span>
                    <span className="mt-2 flex items-center gap-1 text-xs text-slate-400"><CalendarDays size={13}/> {formatDate(item.appointment_date)}</span>
                  </button>
                ))}
                {rooms.length === 100 && <p className="text-xs text-slate-400">Showing the latest 100 accessible consultations.</p>}
              </div>}
          </aside>
          <section className="flex min-h-[530px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#FB923C]/25 bg-[#240B1A]/80">
            {!room ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-slate-300">
                <MessageSquare size={36} className="text-[#FBBF24]"/>
                <p>Select a consultation to open its messages.</p>
              </div>
            ) : (
              <>
                <header className="flex items-center justify-between gap-2 border-b border-white/10 p-4">
                  <div className="min-w-0">
                    <h2 className="truncate font-bold">{room.peer_name}</h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-300"><Lock size={13}/> Private consultation · <span className="capitalize">{room.status}</span></p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#FBBF24]/25 px-3 py-1 text-xs text-[#FDE68A]">{room.can_send ? "Open" : "Read only"}</span>
                </header>
                <div className="flex h-[430px] flex-col gap-4 overflow-y-auto px-4 py-5">
                  {(cursor || currentChat?.has_older) && (
                    <div className="flex justify-center gap-2">
                      {currentChat?.has_older && <button type="button" disabled={sending || chatLoading}
                        onClick={() => { const first = currentChat.messages[0]; if (first) setHistory((old) => [...old, first.id]); }}
                        className="text-xs text-[#FDE68A] hover:underline">Older messages</button>}
                      {cursor && <button type="button" onClick={() => setHistory([])} className="text-xs text-[#FDE68A] hover:underline">Back to latest</button>}
                    </div>
                  )}
                  {chatError ? <p role="alert" className="rounded-xl bg-rose-950/40 p-3 text-sm text-rose-200">{chatError}</p> : !currentChat ?
                    <p className="text-center text-sm text-slate-300">Loading messages...</p> : currentChat.messages.length === 0 ?
                    <p className="mt-8 text-center text-sm text-slate-300">No messages yet. Start your consultation below.</p> :
                    currentChat.messages.map((message) => (
                      <div key={message.id} className={`flex ${message.mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${message.mine ? "bg-[#633349] text-white" : "bg-[#311B29] text-[#F8FAFC]"}`}>
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>
                          <p className="mt-2 text-right text-[11px] text-slate-300">{formatDate(message.created_at)}</p>
                        </div>
                      </div>
                    ))}
                  <div ref={messageEnd}/>
                </div>
                <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="space-y-2 border-t border-white/10 p-4">
                  {sendError && <p role="alert" className="text-xs text-rose-200">{sendError}</p>}
                  <div className="flex items-end gap-2">
                    <textarea aria-label="Message" rows={2} maxLength={2000}
                      disabled={!canSend || sending} value={text}
                      onChange={(event) => setDraft({ room: activeId, text: event.target.value, nonce: null })}
                      placeholder={cursor ? "Return to latest messages to send." : canSend ? "Type your message..." : "Messaging is unavailable."}
                      className="min-w-0 flex-1 resize-y rounded-xl border border-white/15 bg-[#12060E] p-3 text-sm outline-none focus:border-[#FBBF24] disabled:opacity-50"/>
                    <button type="submit" disabled={!canSend || sending || !text.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FBBF24] p-3 font-bold text-[#12060E] hover:bg-[#FDE68A] disabled:opacity-40">
                      {sending ? <Loader2 size={18} className="animate-spin"/> : <Send size={18}/>} <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">{text.length}/2000 · Messages refresh automatically every 5 seconds.</p>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
