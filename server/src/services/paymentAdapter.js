const crypto = require('crypto');

const ESEWA_DEFAULT_SECRET = '8gBm/:&EnhH.1/q';
const ESEWA_DEFAULT_PRODUCT_CODE = 'EPAYTEST';
const ESEWA_SANDBOX_URL = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

function getEsewaConfig() {
  return {
    secretKey: process.env.ESEWA_SECRET_KEY || ESEWA_DEFAULT_SECRET,
    productCode: process.env.ESEWA_PRODUCT_CODE || ESEWA_DEFAULT_PRODUCT_CODE,
    gatewayUrl: process.env.ESEWA_GATEWAY_URL || ESEWA_SANDBOX_URL,
  };
}

/**
 * Generates eSewa ePay v2 HMAC-SHA256 base64 signature.
 * Signed message format: "total_amount=<amt>,transaction_uuid=<uuid>,product_code=<code>"
 */
function signEsewaPayload({ totalAmount, transactionUuid, productCode }) {
  const { secretKey } = getEsewaConfig();
  const message = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
  return crypto.createHmac('sha256', secretKey).update(message).digest('base64');
}

/**
 * Prepares payment initiation payload for either eSewa ePay v2 sandbox
 * or simulated mode (used for offline tests).
 */
function initiatePayment({
  provider = 'esewa',
  bookingId,
  bookingCode,
  amountNpr,
  successUrl,
  failureUrl,
}) {
  const formattedAmount = Number(amountNpr).toFixed(2);
  const transactionUuid = `${bookingCode}-${Date.now()}`;

  if (provider === 'simulated') {
    return {
      provider: 'simulated',
      transaction_uuid: transactionUuid,
      amount: formattedAmount,
      status: 'initiated',
      gateway_url: null,
      form_fields: null,
    };
  }

  const { productCode, gatewayUrl } = getEsewaConfig();
  const signature = signEsewaPayload({
    totalAmount: formattedAmount,
    transactionUuid,
    productCode,
  });

  const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
  return {
    provider: 'esewa',
    transaction_uuid: transactionUuid,
    amount: formattedAmount,
    status: 'initiated',
    gateway_url: gatewayUrl,
    form_fields: {
      amount: formattedAmount,
      tax_amount: '0',
      total_amount: formattedAmount,
      transaction_uuid: transactionUuid,
      product_code: productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: successUrl || `${clientBase}/bookings/${bookingId}?payment=success`,
      failure_url: failureUrl || `${clientBase}/bookings/${bookingId}?payment=failed`,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature,
    },
  };
}

/**
 * Verifies eSewa ePay v2 payment callback signature (or accepts simulated outcome).
 */
function verifyPayment({ provider = 'esewa', totalAmount, transactionUuid, signature, status }) {
  if (provider === 'simulated') {
    const paid = !status || String(status).toUpperCase() === 'COMPLETE';
    return { valid: paid, reason: paid ? null : 'Simulated payment failed' };
  }

  if (!totalAmount || !transactionUuid || !signature) {
    return { valid: false, reason: 'Missing eSewa verification fields' };
  }

  if (status && String(status).toUpperCase() !== 'COMPLETE') {
    return { valid: false, reason: `eSewa payment status is ${status}` };
  }

  const { productCode } = getEsewaConfig();
  const expected = signEsewaPayload({
    totalAmount: Number(totalAmount).toFixed(2),
    transactionUuid,
    productCode,
  });

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return { valid: false, reason: 'Invalid eSewa signature' };
  }

  return { valid: true, reason: null };
}

module.exports = {
  getEsewaConfig,
  signEsewaPayload,
  initiatePayment,
  verifyPayment,
};
