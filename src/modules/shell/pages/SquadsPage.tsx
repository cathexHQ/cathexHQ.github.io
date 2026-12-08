import { Card } from '../../design-system/Card';
import { DemoNotice } from '../DemoNotice';

/** Clearly fictional — illustrates layout only. Squads is a new feature; no real data exists yet. */
const DEMO_SQUADS = [
  { name: 'Contoh Squad A', members: 0, desc: 'Contoh tata letak kartu squad — fitur baru, belum ada data asli.' },
  { name: 'Contoh Squad B', members: 0, desc: 'Squads untuk komunitas trader bisa berkumpul dan berdiskusi bersama.' },
];

export function SquadsPage() {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Squads</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Fitur baru (tidak ada di V1) untuk komunitas trader berkumpul per grup/minat.
        </p>
      </Card>

      <DemoNotice>
        squad di bawah ini contoh tampilan saja. Belum ada backend, keanggotaan, atau data asli
        — ini murni gambaran tata letak.
      </DemoNotice>

      <div className="grid gap-3 sm:grid-cols-2">
        {DEMO_SQUADS.map((squad, i) => (
          <Card key={i}>
            <h2 className="text-sm font-semibold text-cathex-text">{squad.name}</h2>
            <p className="mt-1 text-xs text-cathex-muted">{squad.desc}</p>
            <p className="mt-2 text-xs text-cathex-muted">{squad.members} anggota</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
