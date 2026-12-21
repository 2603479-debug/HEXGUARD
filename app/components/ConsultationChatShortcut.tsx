"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, Lock, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Side = "client" | "lawyer";
type Room = {
  room_id: string;
  peer_name: string;
  peer_role: "client" | "lawyer";
  appointment_date: string | null;
  status: string;
  can_send: boolean;
};

function formatDate(value: string | null) {
  if (!value) return "Appointment date not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Appointment date not specified";
  return date.toLocaleString("en-PK", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi",
  });
}

export default function ConsultationChatShortcut({ side }: { side: Side }) {
  const [supabase] = useState(() => createClient());
  const currentIdentity = useRef<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let revision = 0;
    function applyIdentity(id: string | null) {
      if (cancelled || currentIdentity.current === id) return;
      currentIdentity.current = id;
      setRooms([]);
      setError(false);
      setUserId(id);
    }
    const initialRevision = revision;
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!cancelled && revision === initialRevision) applyIdentity(error ? null : data.user?.id ?? null);
    }).catch(() => {
      if (!cancelled && revision === initialRevision) applyIdentity(null);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      revision += 1;
      applyIdentity(session?.user.id ?? null);
    });
    return () => { cancelled = true; subscription.subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let running = false;
    const peerRole = side === "client" ? "lawyer" : "client";

    async function refresh() {
      if (cancelled || running || currentIdentity.current !== userId || document.hidden) return;
      running = true;
      try {
        // This function returns only rooms the authenticated account can access.
        const { data, error: rpcError } = await supabase.rpc("hexguard_chat_list");
        if (cancelled || currentIdentity.current !== userId) return;
        if (rpcError || !Array.isArray(data)) throw new Error("Chat list unavailable.");
        setRooms((data as Room[]).filter((room) => room.peer_role === peerRole && typeof room.room_id === "string"));
        setError(false);
      } catch {
        if (!cancelled && currentIdentity.current === userId) {
          setRooms([]);
          setError(true);
        }
      } finally {
        running = false;
      }
    }

    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    function resume() { if (!document.hidden) void refresh(); }
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [supabase, userId, side]);

  // The request/booking interface is unchanged until a real chat is authorized.
  if (!userId) return null;
  if (error) return (
    <p role="status" className="my-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
      Consultation chat status is temporarily unavailable. It will retry automatically.
    </p>
  );
  if (!rooms.length) return null;

  const lawyer = side === "lawyer";
  const panelStyle = lawyer
    ? "border-[#FBBF24]/25 bg-[#4A2511]/20"
    : "border-[#2DD4BF]/25 bg-[#0A1929]/80";
  const accent = lawyer ? "text-[#FBBF24]" : "text-[#2DD4BF]";
  const buttonStyle = lawyer
    ? "bg-[#FBBF24] text-[#0E0806] hover:bg-[#FDE68A]"
    : "bg-gradient-to-r from-[#2DD4BF] to-[#60A5FA] text-[#040B14] hover:brightness-110";

  return (
    <section className={`my-6 rounded-2xl border p-4 text-white sm:p-6 ${panelStyle}`}>
      <div className="mb-4 flex items-center gap-3">
        <MessageSquare size={25} className={`shrink-0 ${accent}`}/>
        <div>
          <h2 className="text-lg font-bold">{lawyer ? "Assigned Consultation Chats" : "Your Consultation Chats"}</h2>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-300"><Lock size={13}/> Private consultation rooms</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {rooms.map((room) => (
          <article key={room.room_id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">{lawyer ? "Assigned client" : "Assigned lawyer"}</p>
                <h3 className="mt-1 break-words font-bold">{room.peer_name || "Consultation participant"}</h3>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${room.can_send ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-white/15 bg-white/5 text-slate-300"}`}>
                {room.can_send ? "Chat available" : "Read only"}
              </span>
            </div>
            <p className="flex items-start gap-2 text-xs text-slate-300">
              <CalendarDays size={15} className="shrink-0"/> {formatDate(room.appointment_date)}
            </p>
            <Link href={`/consultation-chat?room=${encodeURIComponent(room.room_id)}`}
              prefetch={false}
              className={`mt-auto flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${buttonStyle}`}>
              <MessageSquare size={16}/>
              {room.can_send ? (lawyer ? "Consult with Client" : "Start Consultation") : "View Chat History"}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
