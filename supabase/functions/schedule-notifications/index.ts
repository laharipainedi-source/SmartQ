import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const FAST2SMS_API_KEY = Deno.env.get('FAST2SMS_API_KEY');
    if (!FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get current IST time
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);
    const istDate = istNow.toISOString().split('T')[0];
    const istHours = istNow.getUTCHours();
    const istMinutes = istNow.getUTCMinutes();

    // Get upcoming bookings for today
    const { data: bookings, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('status', 'upcoming')
      .eq('booking_date', istDate);

    if (error) throw error;

    const notifications: string[] = [];

    for (const booking of bookings || []) {
      if (!booking.phone) continue;

      const [bookingHour, bookingMin] = booking.booking_time.split(':').map(Number);
      const bookingMinutes = bookingHour * 60 + bookingMin;
      const currentMinutes = istHours * 60 + istMinutes;
      const diff = bookingMinutes - currentMinutes;

      const cleanPhone = booking.phone.replace(/[\s\-\+]/g, '').replace(/^91/, '');

      // 1 hour before (55-65 min window)
      if (diff >= 55 && diff <= 65 && !booking.notification_sent_1hr) {
        const msg = `SmartQ Reminder: Your appointment at ${booking.institution_name} for ${booking.service_name} is in 1 hour at ${booking.booking_time} IST. Token: ${booking.token_number}`;
        await sendSMS(FAST2SMS_API_KEY, cleanPhone, msg);
        await supabase.from('bookings').update({ notification_sent_1hr: true }).eq('id', booking.id);
        notifications.push(`1hr reminder sent to ${cleanPhone}`);
      }

      // 30 min before (25-35 min window)
      if (diff >= 25 && diff <= 35 && !booking.notification_sent_30min) {
        const msg = `SmartQ Reminder: Your appointment at ${booking.institution_name} is in 30 minutes at ${booking.booking_time} IST. Token: ${booking.token_number}. Please start heading there!`;
        await sendSMS(FAST2SMS_API_KEY, cleanPhone, msg);
        await supabase.from('bookings').update({ notification_sent_30min: true }).eq('id', booking.id);
        notifications.push(`30min reminder sent to ${cleanPhone}`);
      }

      // 15 min before (10-20 min window)
      if (diff >= 10 && diff <= 20 && !booking.notification_sent_15min) {
        const msg = `SmartQ: Your turn at ${booking.institution_name} is in 15 minutes! Token: ${booking.token_number}. Time: ${booking.booking_time} IST.`;
        await sendSMS(FAST2SMS_API_KEY, cleanPhone, msg);
        await supabase.from('bookings').update({ notification_sent_15min: true }).eq('id', booking.id);
        notifications.push(`15min reminder sent to ${cleanPhone}`);
      }
    }

    return new Response(JSON.stringify({ success: true, notifications }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Schedule notifications error:', msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function sendSMS(apiKey: string, phone: string, message: string) {
  const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      'authorization': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: 'q',
      message,
      language: 'english',
      flash: 0,
      numbers: phone,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    console.error('SMS send failed:', data);
  }
  return data;
}
