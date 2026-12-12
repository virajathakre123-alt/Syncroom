'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AudioLines, Check, ChevronDown, CircleHelp, Copy, ExternalLink, Link2, MessageCircle, MoreHorizontal, Music2, Pause, Play, Radio, Send, Settings2, Share2, ShieldCheck, Users, Volume2, Wifi, WifiOff, X } from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { extractYouTubeId } from '@/lib/youtube';

type Participant = { id: string; name: string };
type ChatMessage = { id: string; name: string; text: string; time: number };
type RoomState = { videoId: string | null; playing: boolean; position: number; updatedAt: number; participants: Participant[]; messages: ChatMessage[] };
type Player = { playVideo:()=>void; pauseVideo:()=>void; seekTo:(seconds:number,allowSeekAhead:boolean)=>void; getCurrentTime:()=>number; getPlayerState:()=>number; loadVideoById:(id:string)=>void; cueVideoById:(id:string)=>void; destroy:()=>void };
declare global { interface Window { YT?: { Player: new (element: HTMLElement, options: object) => Player; PlayerState: { PLAYING:number; PAUSED:number; BUFFERING:number; CUED:number }; }; onYouTubeIframeAPIReady?:()=>void } }

const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

export default function RoomClient({ roomId }: { roomId:string }) {
  const router = useRouter();
  const [name,setName] = useState('Guest');
  const [ready,setReady] = useState(false);
  const [connected,setConnected] = useState(false);
  const [roomError,setRoomError] = useState('');
  const [videoInput,setVideoInput] = useState('');
  const [videoId,setVideoId] = useState<string|null>(null);
  const [playing,setPlaying] = useState(false);
  const [position,setPosition] = useState(0);
  const [participants,setParticipants] = useState<Participant[]>([]);
  const [messages,setMessages] = useState<ChatMessage[]>([]);
  const [chatInput,setChatInput] = useState('');
  const [copied,setCopied] = useState(false);
  const [chatOpen,setChatOpen] = useState(true);
  const [showPeople,setShowPeople] = useState(false);
  const [playerReady,setPlayerReady] = useState(false);
  const playerRef = useRef<Player|null>(null);
  const playerElementRef = useRef<HTMLDivElement|null>(null);
  const suppressRef = useRef(false);
  const lastPositionRef = useRef(0);
  const lastTickRef = useRef(0);
  const lastEmitRef = useRef(0);
  const stateRef = useRef<RoomState|null>(null);
  const lastVideoRef = useRef<string|null>(null);
  const socket = getSocket();

  useEffect(()=>{ const stored = sessionStorage.getItem('syncroom-name'); if(stored) setName(stored); setReady(true); },[]);

  const applyState = useCallback((state:RoomState)=>{
    stateRef.current = state;
    setVideoId(state.videoId); setPlaying(state.playing); setPosition(state.position);
    setParticipants(state.participants || []); setMessages(state.messages || []);
    if(state.videoId && playerRef.current && playerReady){
      if(lastVideoRef.current !== state.videoId){
        lastVideoRef.current = state.videoId;
        suppressRef.current = true;
        if(state.playing) playerRef.current.loadVideoById(state.videoId);
        else playerRef.current.cueVideoById(state.videoId);
        window.setTimeout(()=>{suppressRef.current=false;},650);
        return;
      }
      const target = state.playing ? state.position + Math.max(0,(Date.now()-state.updatedAt)/1000) : state.position;
      const current = playerRef.current.getCurrentTime?.() || 0;
      if(Math.abs(current-target)>1.8){ suppressRef.current=true; playerRef.current.seekTo(Math.max(0,target),true); window.setTimeout(()=>{suppressRef.current=false;},450); }
      if(state.playing) playerRef.current.playVideo(); else playerRef.current.pauseVideo();
    }
  },[playerReady]);

  useEffect(()=>{
    if(!ready) return;
    const onConnect=()=>{setConnected(true);setRoomError('');socket.emit('room:join',{roomId,name});};
    const onDisconnect=()=>setConnected(false);
    const onJoined=(payload:{state:RoomState;selfId:string})=>{applyState(payload.state);};
    const onState=(state:RoomState)=>applyState(state);
    const onError=(payload:{message:string})=>setRoomError(payload.message);
    const onChat=(message:ChatMessage)=>setMessages(prev=>[...prev.filter(m=>m.id!==message.id),message].slice(-100));
    socket.on('connect',onConnect); socket.on('disconnect',onDisconnect); socket.on('room:joined',onJoined); socket.on('room:state',onState); socket.on('room:error',onError); socket.on('chat:message',onChat);
    if(!socket.connected) socket.connect(); else onConnect();
    return ()=>{socket.off('connect',onConnect);socket.off('disconnect',onDisconnect);socket.off('room:joined',onJoined);socket.off('room:state',onState);socket.off('room:error',onError);socket.off('chat:message',onChat);socket.emit('room:leave',{roomId});};
  },[ready,roomId,name,applyState,socket]);

  useEffect(()=>{
    if(!ready || !playerElementRef.current) return;
    let cancelled=false;
    const init=()=>{
      if(cancelled || !window.YT?.Player || !playerElementRef.current || playerRef.current) return;
      playerRef.current = new window.YT.Player(playerElementRef.current,{ videoId: videoId || undefined, playerVars:{autoplay:0,controls:1,rel:0,playsinline:1,origin:window.location.origin}, events:{
        onReady:()=>{setPlayerReady(true);const s=stateRef.current;if(s?.videoId){playerRef.current?.cueVideoById(s.videoId);if(s.playing){playerRef.current?.seekTo(s.position,true);playerRef.current?.playVideo();}}},
        onStateChange:(event:{data:number})=>{
          if(suppressRef.current) return;
          const YT=window.YT; if(!YT) return;
          const p=playerRef.current; if(!p) return;
          if(event.data===YT.PlayerState.PLAYING){setPlaying(true);const pos=p.getCurrentTime();lastPositionRef.current=pos;lastTickRef.current=Date.now();socket.emit('playback:play',{roomId,position:pos});}
          if(event.data===YT.PlayerState.PAUSED){setPlaying(false);const pos=p.getCurrentTime();lastPositionRef.current=pos;socket.emit('playback:pause',{roomId,position:pos});}
        }
      }});
    };
    if(window.YT?.Player){init();} else {
      const existing=document.querySelector('script[data-youtube-iframe]');
      if(!existing){const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.dataset.youtubeIframe='true';document.head.appendChild(script);}
      const previous=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{previous?.();init();};
    }
    return ()=>{cancelled=true;};
  // The player is intentionally initialized once per mounted room.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ready]);

  useEffect(()=>{
    if(!playerReady) return;
    const timer=window.setInterval(()=>{
      const p=playerRef.current;if(!p)return;
      const now=Date.now();const current=p.getCurrentTime();setPosition(current);
      const yt=window.YT;
      if(yt && p.getPlayerState()===yt.PlayerState.PLAYING && !suppressRef.current){
        const elapsed=(now-lastTickRef.current)/1000;const expected=lastPositionRef.current+elapsed;
        if(lastTickRef.current && Math.abs(current-expected)>2.2 && now-lastEmitRef.current>900){socket.emit('playback:seek',{roomId,position:current});lastEmitRef.current=now;}
        lastPositionRef.current=current;lastTickRef.current=now;
      }
    },700);
    return ()=>window.clearInterval(timer);
  },[playerReady,roomId,socket]);

  function changeVideo(e:FormEvent){e.preventDefault();const id=extractYouTubeId(videoInput);if(!id){setRoomError('That YouTube link does not look valid. Paste a video URL or 11-character video ID.');return;}setRoomError('');socket.emit('playback:video',{roomId,videoId:id});setVideoInput('');}
  function sendChat(e:FormEvent){e.preventDefault();const text=chatInput.trim();if(!text)return;socket.emit('chat:send',{roomId,text});setChatInput('');}
  async function copyLink(){try{await navigator.clipboard.writeText(window.location.href);setCopied(true);window.setTimeout(()=>setCopied(false),1800);}catch{setRoomError('Could not access clipboard. Copy the room URL from your address bar.');}}
  function togglePlay(){const p=playerRef.current;if(!p)return;if(playing){const pos=p.getCurrentTime();p.pauseVideo();socket.emit('playback:pause',{roomId,position:pos});}else{const pos=p.getCurrentTime();p.playVideo();socket.emit('playback:play',{roomId,position:pos});}}
  function seek(seconds:number){const p=playerRef.current;if(!p)return;const next=Math.max(0,p.getCurrentTime()+seconds);suppressRef.current=true;p.seekTo(next,true);window.setTimeout(()=>suppressRef.current=false,350);socket.emit('playback:seek',{roomId,position:next});}

  const videoUrl=videoId?`https://www.youtube.com/watch?v=${videoId}`:null;
  const time=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

  return <main className="min-h-screen bg-[#09090d]">
    <header className="sticky top-0 z-30 border-b border-white/[.07] bg-[#09090d]/85 backdrop-blur-xl"><div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 sm:px-7"><div className="flex items-center gap-3"><button onClick={()=>router.push('/')} className="rounded-xl p-2 text-[#9290a0] transition hover:bg-white/5 hover:text-white"><ArrowLeft size={18}/></button><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b69cff] text-[#171020]"><AudioLines size={19}/></span><span className="display text-lg font-extrabold">syncroom<span className="text-[#b69cff]">.</span></span><span className="ml-1 hidden h-5 w-px bg-white/10 sm:block"/><span className="hidden text-xs text-[#858394] sm:block">Listening room</span></div><div className="flex items-center gap-2 sm:gap-3"><div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-[#aaa8b8] sm:flex"><span className={`h-1.5 w-1.5 rounded-full ${connected?'bg-emerald-400':'bg-amber-300'}`}/>{connected?'Connected':'Reconnecting'}</div><button onClick={copyLink} className="btn-secondary flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold sm:px-4">{copied?<Check size={14}/>:<Share2 size={14}/>}<span className="hidden sm:inline">{copied?'Copied':'Share room'}</span><span className="sm:hidden">{copied?'Copied':'Share'}</span></button></div></div></header>

    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#a990ed]"><span className="h-1.5 w-1.5 rounded-full bg-[#b69cff]"/> PRIVATE LISTENING SPACE</div><h1 className="display text-3xl font-extrabold sm:text-4xl">Room <span className="text-[#b69cff]">{roomId}</span></h1><p className="mt-2 text-sm text-[#858394]">Share the link and let everyone tune in.</p></div><div className="flex items-center gap-2"><div className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.03] px-3 py-2.5 text-xs text-[#b3b0bf]"><Users size={14} className="text-[#b69cff]"/>{participants.length}/10 people</div><button onClick={()=>setShowPeople(v=>!v)} className="btn-secondary rounded-xl px-3 py-2.5 text-xs font-semibold sm:hidden">People</button></div></div>
      {roomError && <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-4 py-3 text-sm text-rose-200"><span>{roomError}</span><button onClick={()=>setRoomError('')}><X size={16}/></button></div>}
      {!connected && <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[.06] px-4 py-3 text-xs text-amber-100"><WifiOff size={15}/> Connecting to the room server. Your room will appear when the connection is restored.</div>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 space-y-5">
          <div className="surface overflow-hidden rounded-[24px] p-3 sm:p-4">
            <div className="player-shell relative aspect-video overflow-hidden rounded-2xl bg-[#050509]">
              <div ref={playerElementRef} className="absolute inset-0 h-full w-full" />
              {!videoId && <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_35%,rgba(155,119,255,.18),transparent_58%),#09090f] px-5 text-center"><div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-200/15 bg-violet-300/[.08] text-[#c8b8ff]"><Music2 size={28}/></div><h2 className="display text-xl font-bold sm:text-2xl">Pick the first song</h2><p className="mt-2 max-w-sm text-xs leading-5 text-[#858394]">Paste a YouTube link below. Everyone in this room will load the same video.</p></div>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-1 pt-4"><div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-300/10 text-[#b69cff]"><AudioLines size={19}/></div><div className="min-w-0"><p className="truncate text-sm font-semibold">{videoId?'Now playing in SyncRoom':'Nothing playing yet'}</p><p className="mt-1 text-[11px] text-[#777586]">{videoId?'YouTube video · Shared playback':'Waiting for someone to add a video'}</p></div></div><div className="flex items-center gap-2"><button onClick={()=>seek(-10)} disabled={!videoId} className="btn-secondary rounded-lg px-3 py-2 text-xs disabled:opacity-30">−10s</button><button onClick={togglePlay} disabled={!videoId||!playerReady} className="btn-primary flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-30">{playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button><button onClick={()=>seek(10)} disabled={!videoId} className="btn-secondary rounded-lg px-3 py-2 text-xs disabled:opacity-30">+10s</button></div></div>
            <div className="mt-3 flex items-center gap-3 px-1 text-[10px] tabular-nums text-[#777586]"><span>{time(position)}</span><div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#b69cff] transition-all" style={{width:`${Math.min(100,(position/240)*100)}%`}}/></div><span className="flex items-center gap-1"><Volume2 size={11}/> YouTube audio</span></div>
          </div>
          <div className="surface rounded-[22px] p-4 sm:p-5"><div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-bold">Add a YouTube video</h3><p className="mt-1 text-xs text-[#858394]">Everyone in the room can change what's playing.</p></div><span className="rounded-full bg-white/[.05] px-2.5 py-1 text-[10px] text-[#858394]">YouTube</span></div><form onSubmit={changeVideo} className="flex flex-col gap-2 sm:flex-row"><div className="relative min-w-0 flex-1"><Link2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777586]"/><input value={videoInput} onChange={e=>setVideoInput(e.target.value)} placeholder="Paste a YouTube video link..." className="input-dark h-12 w-full rounded-xl pl-11 pr-4 text-sm placeholder:text-[#666575]"/></div><button type="submit" className="btn-primary flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold">Play for everyone <Play size={15} fill="currentColor"/></button></form>{videoUrl&&<a href={videoUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#a99aD4] hover:text-[#c9baff]">Open current video on YouTube <ExternalLink size={11}/></a>}</div>
          <div className="surface rounded-[22px] p-4 sm:p-5"><div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-300"/><h3 className="text-sm font-bold">Playback is shared, streams are personal</h3></div><p className="mt-2 text-xs leading-5 text-[#858394]">Each person streams directly from YouTube on their own device. SyncRoom shares playback timing only, so video quality adapts independently to each person's connection.</p></div>
        </section>

        <aside className={`surface flex min-h-[560px] flex-col overflow-hidden rounded-[24px] xl:sticky xl:top-[94px] xl:h-[calc(100vh-118px)] xl:min-h-[600px] ${showPeople?'':'hidden xl:flex'}`}>
          <div className="flex items-center justify-between border-b border-white/[.07] p-4"><div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-300/10 text-[#b69cff]"><MessageCircle size={16}/></div><div><h3 className="text-sm font-bold">Room chat</h3><p className="mt-0.5 text-[10px] text-[#777586]">Say something, share a song.</p></div></div><button onClick={()=>setShowPeople(false)} className="text-[#777586] xl:hidden"><X size={17}/></button></div>
          <div className="border-b border-white/[.07] px-4 py-3"><button onClick={()=>setChatOpen(v=>!v)} className="flex w-full items-center justify-between"><span className="flex items-center gap-2 text-xs font-semibold text-[#c4c1cf]"><Users size={14} className="text-[#a990ed]"/> Listening now <span className="rounded-full bg-white/[.07] px-1.5 py-0.5 text-[10px] text-[#9290a0]">{participants.length}</span></span><ChevronDown size={14} className={`text-[#777586] transition ${chatOpen?'':'-rotate-90'}`}/></button>{chatOpen&&<div className="mt-3 flex flex-wrap gap-2">{participants.map(p=><span key={p.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/[.05] py-1 pl-1 pr-2.5 text-[10px] text-[#c5c2d0]"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#b69cff]/20 text-[9px] font-bold text-[#d5c8ff]">{p.name.slice(0,1).toUpperCase()}</span>{p.name}{p.name===name?' (you)':''}</span>)}{participants.length===0&&<span className="text-[11px] text-[#777586]">Waiting for listeners…</span>}</div>}</div>
          <div className="scrollbar flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">{messages.length===0?<div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[.04] text-[#777586]"><MessageCircle size={20}/></div><p className="text-xs font-semibold text-[#c4c1cf]">It's quiet in here.</p><p className="mt-1 max-w-[190px] text-[11px] leading-5 text-[#777586]">Break the ice. Send the first message or drop a song link.</p></div>:messages.map(m=><div key={m.id} className="flex gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-300/15 text-[10px] font-bold text-[#cbbcff]">{m.name.slice(0,1).toUpperCase()}</span><div className="min-w-0 flex-1"><div className="flex items-baseline gap-2"><span className="text-[11px] font-semibold text-[#d0cdda]">{m.name}</span><span className="text-[9px] text-[#666575]">{new Date(m.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></div><p className="mt-1 break-words text-xs leading-5 text-[#a5a3b3]">{m.text}</p></div></div>)}</div>
          <form onSubmit={sendChat} className="border-t border-white/[.07] p-3"><div className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-[#0b0b12] p-1.5"><input value={chatInput} onChange={e=>setChatInput(e.target.value)} maxLength={500} placeholder="Send a message..." className="h-9 min-w-0 flex-1 bg-transparent px-2 text-xs text-white outline-none placeholder:text-[#666575]"/><button type="submit" disabled={!chatInput.trim()} className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#b69cff] text-[#171020] transition hover:bg-[#c5b2ff] disabled:opacity-30"><Send size={15}/></button></div><p className="mt-2 px-1 text-[9px] text-[#666575]">Be kind. Everyone in the room can see messages.</p></form>
        </aside>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] text-[#626171]"><span className="flex items-center gap-1.5"><Wifi size={12}/> Real-time connection</span><span className="flex items-center gap-1.5"><Users size={12}/> Maximum 10 listeners</span><span className="flex items-center gap-1.5"><ShieldCheck size={12}/> No account required</span></div>
    </div>
  </main>;
}
