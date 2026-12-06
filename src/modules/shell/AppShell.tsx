import { Card } from '../design-system/Card';
import { MODULES, type ModuleState } from './ModuleStatus';

const stateLabel: Record<ModuleState, string> = {
  working: 'Berfungsi',
  scaffolded: 'Scaffolded',
  'not-started': 'Belum dimulai',
};

const stateColor: Record<ModuleState, string> = {
  working: 'text-emerald-400',
  scaffolded: 'text-amber-400',
  'not-started': 'text-cathex-muted',
};

export function AppShell() {
  return (
    <div className="min-h-screen bg-cathex-bg text-cathex-text">
      <header className="border-b border-cathex-muted/20 px-4 py-4 md:px-8">
        <h1 className="text-lg font-semibold">
          CATHEX <span className="text-cathex-accent">V2</span>{' '}
          <span className="text-cathex-muted font-normal">— dev build, Core Chain only</span>
        </h1>
      </header>
      <main className="px-4 py-6 md:px-8 space-y-4">
        <Card>
          <p className="text-sm text-cathex-muted">
            Ini bukan aplikasi yang sudah jadi. Halaman ini menampilkan status nyata tiap modul,
            bukan tampilan akhir. V1 (Supra) tetap berjalan di produksi dan tidak terpengaruh oleh
            kode ini.
          </p>
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-cathex-text">Status modul</h2>
          <ul className="divide-y divide-cathex-muted/10">
            {MODULES.map((m) => (
              <li key={m.name} className="flex items-start justify-between gap-4 py-2 text-sm">
                <div>
                  <div className="text-cathex-text">{m.name}</div>
                  {m.note && <div className="text-xs text-cathex-muted">{m.note}</div>}
                </div>
                <span className={`shrink-0 text-xs font-medium ${stateColor[m.state]}`}>
                  {stateLabel[m.state]}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </main>
    </div>
  );
}
