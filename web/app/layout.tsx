import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SyncRoom — Listen together, wherever you are',
  description: 'Create a room, share a link, and listen to YouTube together in sync. No account needed.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
