import React from 'react';
import { StudioCanvasHost } from '@/components/canvas/StudioCanvasHost';
import { salesTabToSubTab, salesSubTabToErpTab } from './salesCanvasNav';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const SALES_CANVAS_CACHE_BUST = 'sales-sellers-hydrate-20261205a';

export function SalesCanvasPage({ activeTab, onNavigate }: Props) {
  return (
    <StudioCanvasHost
      moduleKey="sales"
      canvasPath="/canvas/sales/"
      cacheBust={SALES_CANVAS_CACHE_BUST}
      activeTab={activeTab}
      onNavigate={onNavigate}
      tabToSubTab={salesTabToSubTab}
      subTabToErpTab={salesSubTabToErpTab}
      defaultSubTab="sales-invoices"
      title="Ma7aly Sales Canvas"
    />
  );
}
