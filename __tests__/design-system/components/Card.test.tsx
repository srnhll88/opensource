import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Card } from '../../../design-system-v2/components/Card';
import { ThemeProvider } from '../../../design-system-v2/theme';
import { Text } from 'react-native';

describe('Card Component', () => {
  it('renders children correctly', () => {
    const { getByText } = render(
      <ThemeProvider>
        <Card>
          <Text>Card Content</Text>
        </Card>
      </ThemeProvider>
    );
    expect(getByText('Card Content')).toBeTruthy();
  });

  it('triggers onPress callback when pressed', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <Card onPress={onPressMock}>
          <Text>Clickable Card</Text>
        </Card>
      </ThemeProvider>
    );

    fireEvent.press(getByText('Clickable Card'));
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });
});
