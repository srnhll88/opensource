import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../../../design-system-v2/components/Button';
import { ThemeProvider } from '../../../design-system-v2/theme';

describe('Button Component', () => {
  it('renders correctly with title', () => {
    const { getByText } = render(
      <ThemeProvider>
        <Button title="Press Me" />
      </ThemeProvider>
    );
    expect(getByText('Press Me')).toBeTruthy();
  });

  it('triggers onPress callback when pressed', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <Button title="Press Me" onPress={onPressMock} />
      </ThemeProvider>
    );

    fireEvent.press(getByText('Press Me'));
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });

  it('has disabled accessibility state when disabled prop is true', () => {
    const { getByRole } = render(
      <ThemeProvider>
        <Button title="Press Me" disabled />
      </ThemeProvider>
    );

    const button = getByRole('button');
    expect(button.props.accessibilityState.disabled).toBe(true);
  });
});
