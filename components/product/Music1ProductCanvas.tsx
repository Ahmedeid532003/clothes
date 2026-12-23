import React from 'react';
import { StudioCanvasHost } from '@/components/canvas/StudioCanvasHost';
import { tabToProductModuleSubTab } from './productModuleNav';

type Props = {
  activeTab: string;
  onNavigate?: (tab: string) => void;
};

/** Bump on every products-canvas deploy so the iframe bypasses stale HTML/JS. */
const PRODUCT_CANVAS_CACHE_BUST = 'products-ui-20261223c';

/**
 * Product canvas host — same stable iframe pattern as sales/customers.
 * Parent shell posts JWT + tab; do not remount on every sub-tab change.
 */
export function Music1ProductCanvas({ activeTab, onNavigate }: Props) {
  return (
    <StudioCanvasHost
      moduleKey="product"
      canvasPath="/canvas/product/"
      cacheBust={PRODUCT_CANVAS_CACHE_BUST}
      activeTab={activeTab}
      onNavigate={onNavigate ?? (() => {})}
      tabToSubTab={tabToProductModuleSubTab}
      subTabToErpTab={(sub) => sub}
      defaultSubTab="products-list"
      title="Ma7aly Product Canvas"
      bgClassName="bg-white"
      className="music1-product-canvas flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white"
    />
  );
}
