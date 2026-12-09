import { Page } from '../Page';
import { MODULES, type ModuleState } from '../ModuleStatus';

const stateLabel: Record<ModuleState, string> = {
  working: 'Berfungsi',
  scaffolded: 'Scaffolded',
  'not-started': 'Belum dimulai',
};

const stateColor: Record<ModuleState, string> = {
  working: 'text-buy',
  scaffolded: 'text-cyan',
  'not-started': 'text-faint',
};

export function StatusPage() {
  return (
    <Page
      title="Status modul (jujur, bukan marketing)"
      note="Supaya tidak ada yang — termasuk tim sendiri — mengira sebuah stub sudah jadi fitur. V1 (Supra) tetap berjalan di produksi dan tidak terpengaruh kode ini."
    >
      <ul className="divide-y divide-line">
        {MODULES.map((m) => (
          <li key={m.name} className="flex items-start justify-between gap-4 py-2 text-sm">
            <div>
              <div className="text-fg">{m.name}</div>
              {m.note && <div className="text-xs text-muted">{m.note}</div>}
            </div>
            <span className={`shrink-0 text-xs font-medium ${stateColor[m.state]}`}>{stateLabel[m.state]}</span>
          </li>
        ))}
      </ul>
    </Page>
  );
}
