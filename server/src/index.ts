import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { Server, Socket } from 'socket.io';

const PORT = Number(process.env.PORT || 4000);
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',').map(s=>s.trim());
const app = express();
app.use(cors({ origin: origins, credentials: true }));
app.get('/health', (_req,res)=>res.json({ok:true,service:'syncroom-realtime',rooms:rooms.size}));
const httpServer = createServer(app);
const io = new Server(httpServer,{ cors:{origin:origins,methods:['GET','POST'],credentials:true}, transports:['websocket','polling'] });

type Participant = { id:string; name:string };
type Message = { id:string; name:string; text:string; time:number };
type Playback = { videoId:string|null; playing:boolean; position:number; updatedAt:number };
type Room = Playback & { participants:Map<string,Participant>; messages:Message[] };
const rooms = new Map<string,Room>();
const membership = new Map<string,string>();
const roomName = (id:string)=>`room:${id}`;
const cleanName = (value:unknown)=>String(value||'Guest').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,24)||'Guest';
const validRoom = (value:unknown)=>String(value||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,16);
const validVideo = (value:unknown)=>/^[a-zA-Z0-9_-]{11}$/.test(String(value||''));
const clampPosition = (value:unknown)=>Math.max(0,Math.min(24*60*60,Number.isFinite(Number(value))?Number(value):0));

function snapshot(room:Room){return {videoId:room.videoId,playing:room.playing,position:room.playing?room.position+(Date.now()-room.updatedAt)/1000:room.position,updatedAt:Date.now(),participants:[...room.participants.values()],messages:room.messages.slice(-60)};}
function broadcast(roomId:string){const room=rooms.get(roomId);if(room)io.to(roomName(roomId)).emit('room:state',snapshot(room));}
function leaveRoom(socket:Socket){const roomId=membership.get(socket.id);if(!roomId)return;membership.delete(socket.id);const room=rooms.get(roomId);socket.leave(roomName(roomId));if(!room)return;room.participants.delete(socket.id);if(room.participants.size===0){rooms.delete(roomId);}else broadcast(roomId);}
function error(socket:Socket,message:string){socket.emit('room:error',{message});}

io.on('connection',(socket)=>{
  socket.on('room:join',(payload:{roomId?:unknown;name?:unknown})=>{
    const roomId=validRoom(payload?.roomId);if(!roomId){error(socket,'That room link is not valid.');return;}
    const previous=membership.get(socket.id);if(previous&&previous!==roomId)leaveRoom(socket);
    let room=rooms.get(roomId);
    if(!room){room={videoId:null,playing:false,position:0,updatedAt:Date.now(),participants:new Map(),messages:[]};rooms.set(roomId,room);}
    if(!room.participants.has(socket.id)&&room.participants.size>=10){error(socket,'This room is full. SyncRoom supports up to 10 people.');return;}
    const name=cleanName(payload?.name);room.participants.set(socket.id,{id:socket.id,name});membership.set(socket.id,roomId);socket.join(roomName(roomId));
    socket.emit('room:joined',{selfId:socket.id,state:snapshot(room)});broadcast(roomId);
  });
  socket.on('room:leave',()=>leaveRoom(socket));
  socket.on('playback:video',(payload:{roomId?:unknown;videoId?:unknown})=>{
    const id=validRoom(payload?.roomId);const room=rooms.get(id);if(!room||membership.get(socket.id)!==id)return;
    if(!validVideo(payload?.videoId)){error(socket,'That YouTube video ID is not valid.');return;}
    room.videoId=String(payload.videoId);room.playing=false;room.position=0;room.updatedAt=Date.now();broadcast(id);
  });
  const playback=(event:'playback:play'|'playback:pause'|'playback:seek',payload:{roomId?:unknown;position?:unknown})=>{
    const id=validRoom(payload?.roomId);const room=rooms.get(id);if(!room||membership.get(socket.id)!==id||!room.videoId)return;
    room.position=clampPosition(payload.position);room.updatedAt=Date.now();if(event!=='playback:seek')room.playing=event==='playback:play';
    io.to(roomName(id)).emit('room:state',snapshot(room));
  };
  socket.on('playback:play',(p)=>playback('playback:play',p));
  socket.on('playback:pause',(p)=>playback('playback:pause',p));
  socket.on('playback:seek',(p)=>playback('playback:seek',p));
  socket.on('chat:send',(payload:{roomId?:unknown;text?:unknown})=>{
    const id=validRoom(payload?.roomId);const room=rooms.get(id);if(!room||membership.get(socket.id)!==id)return;
    const text=String(payload?.text||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,500);if(!text)return;
    const participant=room.participants.get(socket.id);if(!participant)return;
    const message:Message={id:randomUUID(),name:participant.name,text,time:Date.now()};room.messages.push(message);if(room.messages.length>100)room.messages=room.messages.slice(-100);
    io.to(roomName(id)).emit('chat:message',message);
  });
  socket.on('disconnect',()=>leaveRoom(socket));
});

httpServer.listen(PORT,()=>console.log(`SyncRoom realtime server listening on :${PORT}`));
