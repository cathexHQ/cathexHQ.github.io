import { Card } from '../../design-system/Card';
import { DemoNotice } from '../DemoNotice';

/** Clearly fictional — illustrates layout only. Never real users or real posts. */
const DEMO_POSTS = [
  { handle: '@contoh_pengguna', text: 'Tampilan feed sosial CATHEX akan ada di sini. Belum terhubung ke data asli.' },
  { handle: '@contoh_lain', text: 'Ini hanya contoh tata letak kartu postingan, bukan aktivitas pengguna sungguhan.' },
];

export function SocialPage() {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Sosial</h1>
        <p className="mt-1 text-sm text-cathex-muted">Feed komunitas CATHEX seputar koin dan trading di Core Chain.</p>
      </Card>

      <DemoNotice>
        postingan di bawah ini contoh tampilan (mockup) saja, bukan aktivitas pengguna asli.
        Modul sosial belum terhubung ke backend atau basis data apa pun.
      </DemoNotice>

      <div className="space-y-3">
        {DEMO_POSTS.map((post, i) => (
          <Card key={i}>
            <p className="text-sm font-semibold text-cathex-text">{post.handle}</p>
            <p className="mt-1 text-sm text-cathex-muted">{post.text}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
