import { FormField } from 'design-system-v2/forms/TextField';
import { Screen } from 'design-system-v2/components/screen/Screen';
import { DashboardTemplate } from 'shared/templates/DashboardTemplate';

export function LegacyScreen() {
  return (
    <Screen preset="scroll" testID="legacy-screen">
      <FormField />
      <DashboardTemplate />
    </Screen>
  );
}
