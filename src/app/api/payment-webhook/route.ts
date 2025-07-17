import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// This is the webhook handler for Paylink.sa
// You will need to configure this URL in your Paylink.sa dashboard.
// e.g., https://your-app-url.com/api/payment-webhook

// WARNING: It's crucial to secure your webhook. Paylink.sa should provide
// a secret key or a way to verify the signature of incoming requests.
// The code below is a basic example and does NOT include signature verification,
// which you MUST add for a production environment.

// You'll need to create a service_role key in your Supabase project's API settings
// and add it to your environment variables as SUPABASE_SERVICE_ROLE_KEY.
// This key has admin privileges and should be kept secret.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const payload = await request.json()

    // --- IMPORTANT: ADD WEBHOOK SIGNATURE VERIFICATION HERE ---
    // For example:
    // const signature = request.headers.get('paylink-signature');
    // const isValid = verifySignature(payload, signature, process.env.PAYLINK_WEBHOOK_SECRET);
    // if (!isValid) {
    //   return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    // }
    // ---

    // Assuming the payload from Paylink contains the transaction ID
    // or some identifier that you passed when creating the payment link.
    // Let's assume you get the `payment_code` back in the webhook.
    // You may need to adjust this based on what Paylink.sa actually sends.
    const { payment_code, status } = payload; // Adjust this to match Paylink's webhook payload

    if (!payment_code) {
      return NextResponse.json({ error: 'Missing payment_code in payload' }, { status: 400 });
    }

    if (status === 'paid') {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({ status: 'paid', paid_at: new Date().toISOString() })
        .eq('payment_code', payment_code)
        .select()
        .single()

      if (error) {
        console.error('Webhook: Supabase update error:', error)
        return NextResponse.json({ error: 'Failed to update payment status', details: error.message }, { status: 500 });
      }

      console.log(`Successfully updated payment ${payment_code} to paid.`)
      // Here you could trigger other actions, like sending a confirmation email.

    } else {
      // Handle other statuses like 'failed' if needed
      console.log(`Received webhook for payment ${payment_code} with status: ${status}. No action taken.`);
    }

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
