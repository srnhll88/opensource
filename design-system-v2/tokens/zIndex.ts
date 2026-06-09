/**
 * Design System V2 - Z-Index Tokens
 *
 * Stacking order management for layered UI. The scale leaves insertion room
 * between major layers so new overlays can be added without churn.
 *
 * @version 3.1.0
 * @updated 2026-03-07
 */

export const zIndex = {
  hide: -1,
  base: 0,
  elevated: 10,
  sticky: 100,
  dropdown: 1000,
  drawer: 1100,
  banner: 1200,
  overlay: 1300,
  modal: 1400,
  bottomSheet: 1450,
  popover: 1500,
  fab: 1550,
  toast: 1600,
  tooltip: 1700,
  loading: 1800,
  debug: 9000,
  max: 9999,
} as const;

export type ZIndexKey = keyof typeof zIndex;

export const semanticZIndex = {
  card: zIndex.base,
  cardHover: zIndex.elevated,
  header: zIndex.sticky,
  bottomNav: zIndex.sticky,
  sideDrawer: zIndex.drawer,
  modalBackdrop: zIndex.overlay,
  modalContent: zIndex.modal,
  sheet: zIndex.bottomSheet,
  fab: zIndex.fab,
  notification: zIndex.toast,
  contextMenu: zIndex.popover,
  pageLoader: zIndex.loading,
} as const;

export type SemanticZIndexKey = keyof typeof semanticZIndex;

export default {
  zIndex,
  semanticZIndex,
};
