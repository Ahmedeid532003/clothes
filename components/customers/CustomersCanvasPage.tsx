import React from 'react';
import { StudioCanvasHost } from '@/components/canvas/StudioCanvasHost';
import {
  customersTabToSubTab,
  customersSubTabToErpTab,
} from './customersCanvasNav';

type Props = {
  activeTab: string;
  onNavigate: (tab: string) => void;
};

const CUSTOMERS_CANVAS_CACHE_BUST = 'customers-consignment-ledger-r5-20261204a';

export function CustomersCanvasPage({ activeTab, onNavigate }: Props) {
  return (
    <StudioCanvasHost
      moduleKey="customers"
      canvasPath="/canvas/customers/"
      cacheBust={CUSTOMERS_CANVAS_CACHE_BUST}
      activeTab={activeTab}
      onNavigate={onNavigate}
      tabToSubTab={customersTabToSubTab}
      subTabToErpTab={customersSubTabToErpTab}
      defaultSubTab="customer-data"
      title="Ma7aly Customers Canvas"
    />
  );
}
