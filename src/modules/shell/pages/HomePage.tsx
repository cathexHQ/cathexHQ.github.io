import { useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { CALLOUT_CHARS, CALLOUT_WORDS, countWords } from '../social-text';
import type { PageContext } from './types';

/**
 * Home / feed. Matches CATHEX V1's "Callouts" page (checkpoint/v1-source-extracted,
 * src/components/callouts.tsx) — same tab row (Callouts/Following/People/Desk),
 * same composer shape, same empty-state tone. V1 itself shows an honest
 * message when a feed has no data rather than inventing posts; V2 has no
 * social backend yet at all, so every tab here is that same honest empty
 * state instead of fabricated posts — the composer is real UI, but
 * posting says plainly that nothing is saved yet.
 */

type Feed = 'callouts' | 'following' | 'people' | 'desk';

const TABS: Array<[Feed, string]> = [
  ['callouts', 'Callouts'],
  ['following', 'Following'],
  ['people', 'People'],
  ['desk', 'Desk'],
];

export function HomePage({ wallet }: PageContext) {
  const [feed, setFeed] = useState<Feed>('callouts');
  const [composing, setComposing] = useState(false);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  function publish() {
    const body = text.trim();
    if (!wallet) {
      setNotice('Sambungkan wallet untuk call out. Itu akan membuat profil publik kamu.');
      return;
    }
    if (body.length < 2) {
      setNotice('Callout minimal 2 karakter.');
      return;
    }
    setNotice('Belum terhubung ke backend sosial — postingan ini belum benar-benar tersimpan.');
  }

  return (
    <div className="flex h-full min-h-0 w-full justify-center bg-bg">
      <div className="flex h-full min-h-0 w-full max-w-2xl flex-col">
        <div className="flex items-center gap-3 border-b border-line px-3">
          <div className="flex min-w-0 flex-1 gap-4 overflow-x-auto">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFeed(id)}
                className={cn(
                  'shrink-0 border-b-2 border-transparent py-2 text-sm text-faint',
                  feed === id && 'border-buy font-semibold text-fg',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="grid size-8 shrink-0 place-items-center text-faint" aria-hidden>
            <Upload className="size-4" />
          </span>
        </div>

        {feed === 'callouts' || feed === 'following' ? (
          <div className="border-b border-line px-3 py-2">
            {composing ? (
              <div className="rounded-md border border-line bg-panel px-3 py-3">
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  maxLength={CALLOUT_CHARS}
                  rows={4}
                  placeholder="Call out koin meme di Core"
                  className="w-full resize-none bg-transparent text-sm outline-none"
                />
                <label className="mt-2 block">
                  <span className="text-2xs tracking-wide text-faint uppercase">Koin</span>
                  <select
                    disabled
                    className="mt-1 h-9 w-full rounded-md border border-line bg-bg px-2 text-sm text-faint"
                  >
                    <option>Tanpa kartu posisi — belum ada sumber data token</option>
                  </select>
                </label>
                <div className="mt-3 flex items-center gap-2">
                  <label className="grid size-9 place-items-center rounded-full text-faint">
                    <ImagePlus className="size-4" />
                  </label>
                  <span className={cn('text-2xs', countWords(text) > CALLOUT_WORDS ? 'text-sell' : 'text-faint')}>
                    {countWords(text)}/{CALLOUT_WORDS} kata
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setText('');
                      setComposing(false);
                      setNotice(null);
                    }}
                    className="text-xs text-faint"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={publish}
                    disabled={countWords(text) > CALLOUT_WORDS}
                    className="ml-auto h-8 rounded-md bg-buy px-3 text-sm font-semibold text-ink disabled:opacity-50"
                  >
                    Post
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setComposing(true)}
                className="flex h-9 w-full items-center gap-2 rounded-md border border-line bg-panel px-3 text-left text-sm text-faint"
              >
                Callout baru
              </button>
            )}
            {notice ? <p className="mt-2 text-2xs text-faint">{notice}</p> : null}
          </div>
        ) : null}

        <div className="scroll min-h-0 flex-1 overflow-y-auto">
          {feed === 'people' ? (
            <p className="px-3 py-6 text-sm text-muted">Belum ada profil CATHEX — modul sosial belum terhubung ke backend.</p>
          ) : feed === 'desk' ? (
            <p className="px-3 py-6 text-sm text-muted">
              Belum ada koin di desk — belum ada sumber data token Core yang terverifikasi (lihat tab Coins).
            </p>
          ) : (
            <p className="px-3 py-6 text-sm text-muted">
              Belum ada callout. {wallet ? 'Posting koin meme di Core lewat tombol di atas.' : 'Sambungkan wallet lalu posting koin meme di Core.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
