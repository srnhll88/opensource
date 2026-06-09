import type { TabPreference } from '../stores/homePreferencesStore';

export function applyTabOptionSelection(
  tabs: TabPreference[],
  editingSlot: number,
  option: TabPreference
): TabPreference[] {
  if (editingSlot < 0 || editingSlot >= tabs.length) {
    return tabs;
  }

  const nextTabs = [...tabs];
  const duplicateIndex = nextTabs.findIndex(
    (tab, index) => index !== editingSlot && tab.id === option.id
  );
  const currentInSlot = nextTabs[editingSlot];

  nextTabs[editingSlot] = option;
  if (duplicateIndex >= 0 && currentInSlot) {
    nextTabs[duplicateIndex] = currentInSlot;
  }

  return nextTabs;
}
