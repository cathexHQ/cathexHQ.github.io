import type { ConnectedWallet } from '../../wallet/connect';
import type { RouteId } from '../router';

/** Shared props every top-level page can read from — avoids each page re-deriving wallet/nav state. */
export interface PageContext {
  wallet: ConnectedWallet | null;
  onWalletConnected: (wallet: ConnectedWallet) => void;
  navigate: (route: RouteId) => void;
}
