'use client';
import dynamic from 'next/dynamic';

const GameRoot = dynamic(() => import('@/components/GameRoot'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-ink font-mono text-frost text-sm tracking-[0.4em]">
      ...
    </div>
  ),
});

export default function Page() {
  return <GameRoot />;
}
