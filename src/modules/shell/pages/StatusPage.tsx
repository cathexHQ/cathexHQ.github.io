import { Card } from '../../design-system/Card';
import { MODULES, type ModuleState } from '../ModuleStatus';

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

export function StatusPage() {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Status modul (jujur, bukan marketing)</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Halaman ini ada supaya tidak ada yang — termasuk tim sendiri — mengira sebuah stub
          sudah jadi fitur. V1 (Supra) tetap berjalan di produksi dan tidak terpengaruh kode ini.
        </p>
      </Card>
      <Card>
        <ul className="divide-y divide-cathex-muted/10">
          {MODULES.map((m) => (
            <li key={m.name} className="flex items-start justify-between gap-4 py-2 text-sm">
              <div>
                <div className="text-cathex-text">{m.name}</div>
                {m.note && <div className="text-xs text-cathex-muted">{m.note}</div>}
              </div>
              <span className={`shrink-0 text-xs font-medium ${stateColor[m.state]}`}>{stateLabel[m.state]}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
