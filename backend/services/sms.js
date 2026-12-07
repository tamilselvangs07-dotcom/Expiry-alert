let client;
export async function sendSms(to, body) {
  if (process.env.SMS_PROVIDER !== 'twilio' || !process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_FROM_NUMBER) {
    throw new Error('SMS is not configured. Set SMS_PROVIDER and Twilio credentials in the backend environment.');
  }
  if (!client) { const twilio = (await import('twilio')).default; client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN); }
  const result = await client.messages.create({ to, from: process.env.TWILIO_FROM_NUMBER, body });
  return result.sid;
}
