import { Card } from '../../design-system/Card';
import { NotStartedNotice } from '../DemoNotice';
import type { PageContext } from './types';

export function ProfilePage({ wallet }: PageContext) {
  if (!wallet) {
    return (
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Profil</h1>
        <p className="mt-1 text-sm text-cathex-muted">Sambungkan wallet dulu untuk melihat profil kamu.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Profil</h1>
        <p className="mt-2 text-xs text-cathex-muted">Alamat wallet</p>
        <p className="font-mono text-sm text-cathex-text">{wallet.address}</p>
        <p className="mt-2 text-xs text-cathex-muted">Jaringan</p>
        <p className="text-sm text-cathex-text">Chain id {wallet.chainId}</p>
      </Card>

      <NotStartedNotice>
        nama tampilan, foto, bio, dan riwayat aktivitas belum tersedia — modul profil belum
        punya backend/basis data. Login berbasis tanda tangan wallet (memperbaiki temuan audit
        F-02/F-05 dari V1) juga belum dibangun.
      </NotStartedNotice>
    </div>
  );
}
