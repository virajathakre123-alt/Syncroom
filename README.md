# SyncRoom

A no-login, real-time YouTube listening room for up to 10 people. Each participant plays the YouTube video locally through YouTube's official embedded player; SyncRoom synchronizes playback commands and timestamps rather than relaying or re-encoding media.

## Stack
- Next.js App Router + React + Tailwind CSS
- Node.js + Express + Socket.IO
- YouTube IFrame Player API

## Requirements
- Node.js 20.9+
- npm 10+

## Run locally

```bash
npm install
cp web/.env.example web/.env.local
cp server/.env.example server/.env
npm run dev
```

Open http://localhost:3000. The Socket.IO server runs on http://localhost:4000.

For two-device testing, expose both services through a secure tunnel or deploy them. Set `NEXT_PUBLIC_SOCKET_URL` to the publicly reachable Socket.IO server URL.

## Production deployment

Deploy `web` to a Next.js-compatible host and `server` to a persistent Node.js host that supports WebSockets. Configure:

- `NEXT_PUBLIC_SOCKET_URL` in the web app to the public Socket.IO URL.
- `CLIENT_ORIGIN` in the server to the public web origin (comma-separated origins are supported).
- `PORT` if required by the server host.

The web app is not a media proxy. Each browser loads the official YouTube embed independently, so actual playback quality is selected by YouTube based on each participant's device and network. Browser autoplay policies may require a participant to press Play once after joining.

## Product behavior
- No account or login. A room is identified by a random URL-safe ID.
- Maximum 10 connected participants per room.
- Anyone in the room can change the video, play, pause, seek, and chat.
- New participants receive the current video and playback position.
- Rooms and chat are held in server memory. Restarting the server clears rooms; add Redis/database persistence before scaling to multiple server instances.

## Important notes
- Use YouTube's official embedded player. Do not hide its branding, controls, or ads.
- This is a functional MVP. Add rate limiting, abuse controls, durable room storage, and observability before a public production launch.
