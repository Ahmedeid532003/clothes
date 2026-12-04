import React from 'react';
import { StudioCanvasHost } from '@/components/canvas/StudioCanvasHost';
import { vouchersTabToSubTab, vouchersSubTabToErpTab } from './vouchersCanvasNav';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const VOUCHERS_CANVAS_CACHE_BUST = 'vouchers-cheques-api-r5b-20261204a';

export function VouchersCanvasPage({ activeTab, onNavigate }: Props) {
  return (
    <StudioCanvasHost
      moduleKey="vouchers"
      canvasPath="/canvas/vouchers/"
      cacheBust={VOUCHERS_CANVAS_CACHE_BUST}
      activeTab={activeTab}
      onNavigate={onNavigate}
      tabToSubTab={vouchersTabToSubTab}
      subTabToErpTab={vouchersSubTabToErpTab}
      defaultSubTab="disbursals"
      title="Ma7aly Vouchers Canvas"
    />
  );
}
