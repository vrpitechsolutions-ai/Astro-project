import { RazorpayCheckoutModal } from '../RazorpayCheckoutModal';

jest.mock('react-native', () => ({
  Modal: 'Modal',
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: (s: any) => s },
  Linking: { canOpenURL: jest.fn(async () => true), openURL: jest.fn(async () => undefined) },
}));

describe('RazorpayCheckoutModal', () => {
  it('exports a valid React component', () => {
    expect(typeof RazorpayCheckoutModal).toBe('function');
  });
});
