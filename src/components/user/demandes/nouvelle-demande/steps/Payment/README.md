# Payment Integration - Payzone

This module handles the integration with Payzone payment gateway for processing payments in the Wintime application.

## 📁 File Structure

```
Payment/
├── index.ts                  # Export definitions
├── types.ts                  # TypeScript type definitions
├── PaymentConfig.ts          # Payzone configuration and utilities
├── PayzonePayment.tsx        # Main payment component
├── PaymentCallback.tsx       # Payment result handler
├── PaymentSuccess.tsx        # Success page component
├── PaymentCancel.tsx         # Cancel page component
└── README.md                # This documentation
```

## 🔧 Configuration

### Payzone Credentials
Located in `PaymentConfig.ts`:
```typescript
export const PAYZONE_CONFIG: PayzoneConfig = {
  merchantAccount: 'Wintime_Test',
  paywallSecretKey: 'k7LXMLxMr9juuQDk',
  paywallUrl: 'https://payment-sandbox.payzone.ma/pwthree/launch',
  notificationKey: 'MYosXlk2bbom378k',
  environment: 'sandbox' // Change to 'production' for live
};
```

### Environment Configuration
- **Sandbox**: `https://payment-sandbox.payzone.ma/pwthree/launch`
- **Production**: `https://payment.payzone.ma/pwthree/launch`

## 🚀 Usage

### Basic Integration in Step_eight.tsx
```typescript
import { PayzonePayment } from './Payment';
import { PaymentData } from './Payment/types';

// Prepare payment data
const paymentData: PaymentData = {
  amount: 5400,
  orderId: 'ORDER_123_1234567890',
  customerName: 'John Doe',
  customerEmail: 'john@example.com',
  description: 'Création d\'entreprise SARL',
  returnUrl: 'https://yourapp.com/payment/success',
  cancelUrl: 'https://yourapp.com/payment/cancel',
  notificationUrl: 'https://yourapp.com/api/payment/notification'
};

// Render component
<PayzonePayment
  paymentData={paymentData}
  onSuccess={handleSuccess}
  onError={handleError}
  onCancel={handleCancel}
/>
```

## 🔄 Payment Flow

1. **Step 8**: User selects "Paiement par carte"
2. **PayzonePayment**: Shows loading screen and auto-submits form to Payzone
3. **Payzone Gateway**: User completes payment on Payzone's secure page
4. **Return**: User is redirected back based on payment result:
   - Success → `/payment/success`
   - Cancel → `/payment/cancel`
   - Error → `/payment/cancel` with error parameters

## 📋 URL Parameters

### Success URL Parameters
- `status=success`
- `orderId=ORDER_123_1234567890`
- `transactionId=TXN_ABC123`
- `amount=5400`
- `signature=abc123...`

### Cancel/Error URL Parameters
- `status=cancelled` or `status=failed`
- `orderId=ORDER_123_1234567890`
- `error=Payment cancelled by user`

## 🔐 Security

### Signature Generation
```typescript
const signature = generatePayzoneSignature({
  merchantAccount: 'Wintime_Test',
  orderId: 'ORDER_123',
  amount: 5400,
  returnUrl: 'https://app.com/success',
  cancelUrl: 'https://app.com/cancel',
  notificationUrl: 'https://app.com/api/notify'
});
```

### Important Security Notes
- **Production**: Move signature generation to server-side
- **Validation**: Always validate signatures on return
- **HTTPS**: Use HTTPS for all URLs in production
- **Secrets**: Never expose secret keys in frontend code

## 🔗 Required Routes

Add these routes to your React Router configuration:

```typescript
import { PaymentSuccess, PaymentCancel } from './components/user/demandes/nouvelle-demande/steps/Payment';

// In your router
<Route path="/payment/success" element={<PaymentSuccess />} />
<Route path="/payment/cancel" element={<PaymentCancel />} />
```

## 🌐 API Endpoints

### Notification Endpoint (Backend)
Create `/api/payment/notification` to handle Payzone webhooks:

```php
// Example PHP implementation
<?php
// Validate signature and update payment status
$signature = $_POST['signature'];
$orderId = $_POST['orderId'];
$status = $_POST['status'];

// Validate signature with Payzone notification key
// Update database with payment result
?>
```

## 🧪 Testing

### Test Card Numbers (Sandbox)
- **Success**: 4111111111111111
- **Failure**: 4000000000000002
- **3D Secure**: 4000000000000028

### Test Scenarios
1. **Successful Payment**: Complete flow and verify success page
2. **Cancelled Payment**: Cancel on Payzone and verify cancel page
3. **Failed Payment**: Use failed card and verify error handling
4. **Network Error**: Test with invalid URLs

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure return URLs are properly configured
2. **Signature Mismatch**: Verify secret key and signature generation
3. **Invalid Amount**: Amount should be in centimes for some currencies
4. **Missing Parameters**: Ensure all required fields are provided

### Debug Mode
Set `console.log` statements in:
- `PayzonePayment.tsx` - Form submission
- `PaymentCallback.tsx` - Response handling
- `PaymentConfig.ts` - Signature generation

## 📝 To-Do

- [ ] Move signature generation to backend
- [ ] Implement proper signature validation
- [ ] Add payment status persistence
- [ ] Create admin payment management interface
- [ ] Add payment retry mechanism
- [ ] Implement refund functionality

## 📞 Support

For Payzone integration support:
- Documentation: [Payzone Developer Portal]
- Support: support@payzone.ma
- Technical: Refer to Payzone integration guide
