import cron from 'node-cron';
import { pool } from '../config/db.js';
import { sendSms } from '../services/sms.js';

export function startExpiryReminders() {
  cron.schedule('15 9 * * *', async () => {
    try {
      const { rows } = await pool.query(`SELECT p.*, u.mobile_number, p.expiry_date - CURRENT_DATE AS days_left FROM products p JOIN users u USING(user_id)
        JOIN notification_settings s USING(user_id)
        WHERE s.sms_enabled = TRUE AND s.reminder_enabled = TRUE AND u.mobile_verified = TRUE
        AND p.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 2`);
      for (const p of rows) {
        const days = Number(p.days_left);
        if (![0,1,2].includes(days)) continue;
        const type = days === 2 ? 'two_days' : days === 1 ? 'one_day' : 'today';
        const message = days === 2 ? `Expiry Alert! ${p.product_name} will expire in 2 days (${new Date(`${p.expiry_date}T00:00:00`).toLocaleDateString('en-IN')}). Please use it before expiry.` : days === 1 ? `Reminder! ${p.product_name} will expire tomorrow. Please check and use it before expiry.` : `Final Alert! ${p.product_name} expires today. Please do not use it after expiry.`;
        const inserted = await pool.query(`INSERT INTO notifications(user_id,product_id,mobile_number,notification_message,notification_type,delivery_status)
          VALUES($1,$2,$3,$4,$5,'queued') ON CONFLICT(product_id,notification_date,notification_type) DO NOTHING RETURNING notification_id`, [p.user_id,p.product_id,p.mobile_number,message,type]);
        if (!inserted.rowCount) continue;
        try { const sid = await sendSms(p.mobile_number, message); await pool.query("UPDATE notifications SET delivery_status='sent',provider_message_id=$1 WHERE notification_id=$2",[sid,inserted.rows[0].notification_id]); }
        catch (error) { await pool.query("UPDATE notifications SET delivery_status='failed',error_message=$1 WHERE notification_id=$2",[error.message,inserted.rows[0].notification_id]); }
      }
    } catch (error) { console.error('Expiry reminder job failed:', error.message); }
  }, { timezone: 'Asia/Kolkata' });
}
