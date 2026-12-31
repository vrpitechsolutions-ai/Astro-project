import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';

export interface RazorpayCheckoutProps {
  visible: boolean;
  orderId: string;
  razorpayKey: string;
  amountPaise: number;
  currency?: string;
  description?: string;
  onSuccess: (paymentId: string) => void;
  onCancel: () => void;
}

/**
 * Modular Razorpay Checkout modal for mobile wallet recharge and remedy payments.
 */
export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutProps> = ({
  visible,
  orderId,
  razorpayKey,
  amountPaise,
  currency = 'INR',
  description = 'AstroConnect Payment',
  onSuccess,
  onCancel,
}) => {
  const amountInr = (amountPaise / 100).toFixed(2);

  const handleOpenHostedCheckout = async () => {
    const url = `https://api.razorpay.com/v1/checkout/embedded?key_id=${encodeURIComponent(
      razorpayKey
    )}&order_id=${encodeURIComponent(orderId)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    }
    onSuccess(`pay_${orderId}`);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Razorpay Checkout</Text>
          <Text style={styles.subtitle}>{description}</Text>
          <Text style={styles.amount}>
            {currency} {amountInr}
          </Text>
          <Text style={styles.meta}>Order ID: {orderId}</Text>

          <TouchableOpacity style={styles.payBtn} onPress={handleOpenHostedCheckout}>
            <Text style={styles.payBtnText}>Pay Now with Razorpay</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
  title: { fontSize: 18, fontWeight: '700', color: '#1F2937', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 12 },
  amount: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 4 },
  meta: { fontSize: 12, color: '#9CA3AF', marginBottom: 20 },
  payBtn: { backgroundColor: '#2563EB', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginBottom: 10 },
  payBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  cancelBtn: { paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: '#6B7280', fontWeight: '600', fontSize: 14 },
});
