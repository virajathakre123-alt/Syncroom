'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, AudioLines, Check, Copy, Headphones, Link2, LockKeyhole, MessageCircle, Music2, Radio, Users, Zap } from 'lucide-react';

function makeRoomId() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function HomePage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');
  const [name, setName] = useState('');
  const [showName, setShowName] = useState(false);
  const [joining, setJoining] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState('');

  function enter(mode: 'create' | 'join') {
    setError('');
    if (!name.trim()) { setJoining(mode); setShowName(true); return; }
    const id = mode === 'create' ? makeRoomId() : roomCode.trim().toUpperCase();
    if (!id) { setError('Enter a room code to join.'); return; }
    sessionStorage.setItem('syncroom-name', name.trim().slice(0, 24));
    router.push(`/room/${id}`);
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[540px] w-[760px] -translate-x-1/2 rounded-full bg-violet-500/[0.13] blur-[130px]" />
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-7 lg:px-10">
        <a href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#b69cff] text-[#171020]"><AudioLines size={21} strokeWidth={2.5}/></span><span className="display text-xl font-extrabold tracking-tight">syncroom<span className="text-[#b69cff]">.</span></span></a>
        <div className="hidden items-center gap-7 text-sm text-[#aaa8b8] sm:flex"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400"/> No account needed</span><span>Up to 10 people</span><span>YouTube powered</span></div>
        <div className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-[#aaa8b8]">BETA</div>
      </nav>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-32 lg:pt-20">
        <div className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.07] px-3.5 py-2 text-xs font-medium text-[#c8b8ff]"><span className="h-1.5 w-1.5 rounded-full bg-[#b69cff]"/> YOUR OWN LITTLE LISTENING ROOM</div>
          <h1 className="display text-6xl font-extrabold leading-[.99] tracking-tight sm:text-7xl lg:text-[86px]">Same song.<br/><span className="bg-gradient-to-r from-[#d4c5ff] via-[#a98cff] to-[#8b79ff] bg-clip-text text-transparent">Same moment.</span></h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-[#a5a3b3]">Press play together, even when you're miles apart. Create a room, send a link, and let the music bring you a little closer.</p>

          <div className="surface mt-10 max-w-[510px] rounded-[26px] p-5 shadow-glow sm:p-6">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[.16em] text-[#8d8b9d]">Your display name</label>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="What should we call you?" maxLength={24} className="input-dark h-12 w-full rounded-xl px-4 text-sm text-white placeholder:text-[#666575]" />
            <button onClick={()=>enter('create')} className="btn-primary mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold">Create a room <ArrowRight size={17}/></button>
            <div className="my-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#626171]"><span className="h-px flex-1 bg-white/10"/> OR JOIN A ROOM <span className="h-px flex-1 bg-white/10"/></div>
            <div className="flex gap-2"><input value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase())} onKeyDown={e=>e.key==='Enter'&&enter('join')} placeholder="Enter room code" maxLength={8} className="input-dark h-12 min-w-0 flex-1 rounded-xl px-4 text-sm uppercase tracking-[.16em] text-white placeholder:normal-case placeholder:tracking-normal placeholder:text-[#666575]"/><button onClick={()=>enter('join')} className="btn-secondary flex h-12 items-center gap-2 rounded-xl px-4 text-sm font-semibold">Join <ArrowRight size={16}/></button></div>
            {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
            {showName && !name.trim() && <p className="mt-3 text-xs text-amber-200">Add a display name to enter your room.</p>}
            <p className="mt-4 flex items-center justify-center gap-2 text-[11px] text-[#777586]"><LockKeyhole size={12}/> No sign-up. No downloads. Just a link.</p>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#858394]"><span className="flex items-center gap-2"><Check size={14} className="text-emerald-400"/> Synchronized playback</span><span className="flex items-center gap-2"><Check size={14} className="text-emerald-400"/> Original YouTube stream</span><span className="flex items-center gap-2"><Check size={14} className="text-emerald-400"/> Live chat</span></div>
        </div>

        <div className="relative mx-auto w-full max-w-[570px]">
          <div className="absolute -inset-8 rounded-full bg-violet-500/10 blur-[80px]" />
          <div className="surface relative rounded-[30px] p-3 shadow-[0_30px_100px_rgba(0,0,0,.45)] sm:p-4">
            <div className="flex items-center justify-between px-2 pb-4 pt-1"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-400"/><span className="h-2 w-2 rounded-full bg-amber-300"/><span className="h-2 w-2 rounded-full bg-emerald-400"/></div><span className="text-[10px] font-semibold tracking-[.18em] text-[#737183]">ROOM PREVIEW</span><span className="w-10"/></div>
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_20%,rgba(155,119,255,.26),transparent_55%),linear-gradient(135deg,#262039,#11111a_65%)]">
              <div className="absolute inset-0 opacity-30" style={{backgroundImage:'radial-gradient(circle at 20% 30%, #b69cff 0 1px, transparent 2px), radial-gradient(circle at 70% 70%, #b69cff 0 1px, transparent 2px)',backgroundSize:'44px 44px'}}/>
              <div className="relative flex flex-col items-center"><div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-[0_0_60px_rgba(182,156,255,.25)] backdrop-blur"><Music2 size={34} className="text-[#d8ccff]"/></div><span className="display text-2xl font-bold">A little closer.</span><span className="mt-2 text-xs text-[#aaa5bc]">Your music, in sync.</span></div>
              <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[10px] text-white/80 backdrop-blur"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> SYNCED</div>
              <div className="absolute bottom-4 right-4 flex -space-x-2"><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#17151f] bg-[#b69cff] text-[10px] font-bold text-[#211832]">V</span><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#17151f] bg-[#f0b7a6] text-[10px] font-bold text-[#40251f]">A</span><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#17151f] bg-[#8ed6c4] text-[10px] font-bold text-[#15352e]">+</span></div>
            </div>
            <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4"><div><p className="text-sm font-semibold">Late night listening</p><p className="mt-1 text-[11px] text-[#838193]">2 people listening together</p></div><div className="flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-300"><Radio size={12}/> Live room</div></div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#0b0b11] p-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#262036]"><AudioLines size={17} className="text-[#b69cff]"/></div><div className="min-w-0 flex-1"><div className="h-1.5 w-3/4 rounded-full bg-white/15"/><div className="mt-2 h-1 w-1/2 rounded-full bg-white/[.07]"/></div><div className="flex items-center gap-1 text-[#b69cff]"><span className="h-3 w-1 rounded-full bg-current"/><span className="h-5 w-1 rounded-full bg-current"/><span className="h-4 w-1 rounded-full bg-current"/><span className="h-2 w-1 rounded-full bg-current"/></div></div>
          </div>
          <div className="absolute -left-7 top-[24%] hidden items-center gap-3 rounded-2xl border border-white/10 bg-[#17151f]/90 p-3 shadow-xl backdrop-blur sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e9b7a7] text-xs font-bold text-[#38231f]">A</div><div><p className="text-xs font-semibold">Alex joined</p><p className="mt-0.5 text-[10px] text-[#858394]">just now</p></div></div>
          <div className="absolute -right-5 bottom-[17%] hidden items-center gap-2 rounded-2xl border border-white/10 bg-[#17151f]/90 px-3 py-2.5 shadow-xl backdrop-blur sm:flex"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-300/15 text-[#cbbcff]"><Zap size={14}/></span><span className="text-xs font-medium">In perfect sync</span></div>
        </div>
      </section>

      <section className="relative z-10 border-t border-white/[.06] bg-white/[.015] px-6 py-16 lg:px-10"><div className="mx-auto max-w-7xl"><div className="mb-10 max-w-xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#b69cff]">MADE FOR SHARED MOMENTS</p><h2 className="display mt-3 text-3xl font-bold sm:text-4xl">All together, without the hassle.</h2></div><div className="grid gap-4 md:grid-cols-3"><Feature icon={<Users size={19}/>} title="Up to 10 in a room" body="Bring your favourite people into one shared listening space. No account required."/><Feature icon={<Radio size={19}/>} title="Playback stays in sync" body="Play, pause, skip or seek. Everyone's player follows the same room timeline."/><Feature icon={<MessageCircle size={19}/>} title="The conversation stays here" body="React in real time with a lightweight chat built right into your listening room."/></div><p className="mt-10 text-center text-[11px] text-[#666575]">SyncRoom uses the official YouTube embedded player. Video quality is selected by YouTube for each device and connection.</p></div></section>
      <footer className="relative z-10 flex flex-col items-center justify-between gap-3 px-6 py-7 text-[11px] text-[#666575] sm:flex-row lg:px-10"><span className="display font-bold tracking-tight text-[#aaa8b8]">syncroom.</span><span>Made for the moments between miles.</span><span className="flex items-center gap-2"><Headphones size={13}/> Listen responsibly</span></footer>
    </main>
  );
}

function Feature({icon,title,body}:{icon:ReactNode,title:string,body:string}) { return <div className="surface rounded-2xl p-6"><div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-300/10 text-[#b69cff]">{icon}</div><h3 className="text-base font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#9290a0]">{body}</p></div> }
