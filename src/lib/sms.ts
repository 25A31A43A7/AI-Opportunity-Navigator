export interface SmsDispatchResult {
  sent: boolean;
  provider: 'twilio' | 'fast2sms' | 'demo';
  error?: string;
}

/**
 * Attempts to send an OTP SMS to an Indian mobile number (+91XXXXXXXXXX).
 * Supports Twilio or Fast2SMS when configured via environment variables.
 * Falls back cleanly to demo mode when no SMS provider credentials are set.
 */
export async function sendOtpSms(phoneE164: string, otp: string): Promise<SmsDispatchResult> {
  const message = `Your AI Opportunity Navigator OTP is ${otp}. Valid for 5 minutes. Do not share this code.`;

  // Option 1: Twilio SMS
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const body = new URLSearchParams({
        To: phoneE164,
        From: twilioFrom,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        }
      );
      if (res.ok) {
        return { sent: true, provider: 'twilio' };
      }
      const errText = await res.text().catch(() => '');
      console.error('Twilio SMS error:', res.status, errText.slice(0, 200));
      return { sent: false, provider: 'demo', error: 'SMS gateway rejected the request.' };
    } catch (err) {
      console.error('Twilio SMS network error:', err);
      return { sent: false, provider: 'demo', error: 'Could not reach SMS gateway.' };
    }
  }

  // Option 2: Fast2SMS (India)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2SmsKey) {
    try {
      const digits10 = phoneE164.replace(/\D/g, '').slice(-10);
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2SmsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: digits10,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: 'fast2sms' };
      }
      const errText = await res.text().catch(() => '');
      console.error('Fast2SMS error:', res.status, errText.slice(0, 200));
      return { sent: false, provider: 'demo', error: 'Fast2SMS gateway rejected the request.' };
    } catch (err) {
      console.error('Fast2SMS network error:', err);
      return { sent: false, provider: 'demo', error: 'Could not reach Fast2SMS gateway.' };
    }
  }

  // No real SMS gateway configured — caller falls back to on-screen demo OTP
  return { sent: false, provider: 'demo' };
}
