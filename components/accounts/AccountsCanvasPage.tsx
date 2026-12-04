import React from 'react';
import { StudioCanvasHost } from '@/components/canvas/StudioCanvasHost';
import { accountsTabToSubTab, accountsSubTabToErpTab } from './accountsCanvasNav';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const ACCOUNTS_CANVAS_CACHE_BUST = 'accounts-r5-categories-wallets-20261204a';

export function AccountsCanvasPage({ activeTab, onNavigate }: Props) {
  return (
    <StudioCanvasHost
      moduleKey="accounts"
      canvasPath="/canvas/accounts/"
      cacheBust={ACCOUNTS_CANVAS_CACHE_BUST}
      activeTab={activeTab}
      onNavigate={onNavigate}
      tabToSubTab={accountsTabToSubTab}
      subTabToErpTab={accountsSubTabToErpTab}
      defaultSubTab="account-categories"
      title="Ma7aly Accounts Canvas"
    />
  );
}
