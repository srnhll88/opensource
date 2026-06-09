import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Input } from '../../../design-system-v2/components/Input';
import { ThemeProvider } from '../../../design-system-v2/theme';

describe('Input Component', () => {
  it('renders correctly with placeholder', () => {
    const { getByPlaceholderText } = render(
      <ThemeProvider>
        <Input placeholder="Enter text" value="" />
      </ThemeProvider>
    );
    expect(getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('handles onChangeText callback', () => {
    const onChangeTextMock = jest.fn();
    const { getByPlaceholderText } = render(
      <ThemeProvider>
        <Input placeholder="Enter text" value="" onChangeText={onChangeTextMock} />
      </ThemeProvider>
    );

    fireEvent.changeText(getByPlaceholderText('Enter text'), 'hello');
    expect(onChangeTextMock).toHaveBeenCalledWith('hello');
  });

  it('renders error message when error is provided', () => {
    const { getByText } = render(
      <ThemeProvider>
        <Input placeholder="Enter text" value="" error errorText="This field is required" />
      </ThemeProvider>
    );
    expect(getByText('This field is required')).toBeTruthy();
  });
});
