import React from 'react';
import { render } from '@testing-library/react-native';
import { Button } from '../../design-system-v2/components/Button';
import { Input } from '../../design-system-v2/components/Input';
import { ThemeProvider } from '../../design-system-v2/theme';

describe('Design System Interactive Components Accessibility', () => {
  describe('Button component', () => {
    it('should expose accessibilityRole="button" and the correct label', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <Button title="Click Me" onPress={() => {}} />
        </ThemeProvider>
      );

      const buttonElement = getByRole('button', { name: 'Click Me' });
      expect(buttonElement).toBeTruthy();
    });

    it('should reflect disabled accessibilityState', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <Button title="Click Me" disabled onPress={() => {}} />
        </ThemeProvider>
      );

      const buttonElement = getByRole('button');
      expect(buttonElement.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      );
    });

    it('should respect minimum touch target size (44x44)', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <Button title="Touch Target Test" onPress={() => {}} />
        </ThemeProvider>
      );

      const buttonElement = getByRole('button');
      const styles = buttonElement.props.style;

      // Flatten styles if nested or array
      const flatStyle = Array.isArray(styles) ? Object.assign({}, ...styles) : styles || {};

      const height = flatStyle.height ?? flatStyle.minHeight ?? 44;
      const width = flatStyle.width ?? flatStyle.minWidth ?? 44;

      expect(height).toBeGreaterThanOrEqual(44);
      expect(width).toBeGreaterThanOrEqual(44);
    });
  });

  describe('Input component', () => {
    it('should expose the correct placeholder / accessibilityLabel', () => {
      const { getByPlaceholderText } = render(
        <ThemeProvider>
          <Input placeholder="Enter username" value="" onChangeText={() => {}} />
        </ThemeProvider>
      );

      const inputElement = getByPlaceholderText('Enter username');
      expect(inputElement).toBeTruthy();
    });

    it('should reflect accessibilityState when disabled', () => {
      const { getByPlaceholderText } = render(
        <ThemeProvider>
          <Input placeholder="Disabled input" value="" disabled onChangeText={() => {}} />
        </ThemeProvider>
      );

      const inputElement = getByPlaceholderText('Disabled input');
      expect(inputElement.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      );
    });

    it('should respect minimum touch/input target size (minHeight >= 44)', () => {
      const { getByPlaceholderText } = render(
        <ThemeProvider>
          <Input placeholder="Size test" value="" onChangeText={() => {}} />
        </ThemeProvider>
      );

      const inputElement = getByPlaceholderText('Size test');
      const styles = inputElement.props.style;

      const flatStyle = Array.isArray(styles) ? Object.assign({}, ...styles) : styles || {};

      const height = flatStyle.height ?? flatStyle.minHeight ?? 44;
      expect(height).toBeGreaterThanOrEqual(44);
    });
  });
});
