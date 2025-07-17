import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import crypto from 'crypto-js';

// This is the webhook handler for Paylink.sa
// You must configure this URL in your Paylink.sa dashboard.
// e.g., https://your-app-url.com/api/payment-webhook

// You'll need to create a service_role key in your Supabase project's API settings
// and add it to your environment variables as SUPABASE_SERVICE_ROLE_KEY.
// This key has admin privileges and should be kept secret.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Verifies the signature of the incoming webhook from Paylink.sa.
 * This is a critical security measure to ensure the request is authentic.
 * NOTE: This is a common implementation pattern. You may need to adjust it
 * based on Paylink.sa's specific documentation.
 * @param body The raw request body as text.
 * @param signature The signature from the 'Authorization' header.
 * @param secret The API Secret Key from your Paylink dashboard.
 * @returns {boolean} True if the signature is valid, false otherwise.
 */
function verifySignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature) {
    console.error('Webhook Error: Missing signature');
    return false;
  }
  
  const expectedSignature = crypto.HmacSHA256(body, secret).toString(crypto.enc.Hex);

  if (expectedSignature !== signature) {
    console.error('Webhook Error: Invalid signature');
    return false;
  }

  return true;
}


export async function POST(request: Request) {
  const rawBody = await request.text(); // We need the raw body for signature verification
  const signature = request.headers.get('Authorization'); // Assuming Paylink sends signature here
  const { PAYLINK_API_SECRET_KEY } = process.env;

  if (!PAYLINK_API_SECRET_KEY) {
    console.error('Webhook Error: PAYLINK_API_SECRET_KEY is not set in environment variables.');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // --- CRITICAL: WEBHOOK SIGNATURE VERIFICATION ---
  if (!verifySignature(rawBody, signature, PAYLINK_API_SECRET_KEY)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }
  // ---

  try {
    const payload = JSON.parse(rawBody);

    // Assuming the payload from Paylink contains the transaction ID (orderNumber)
    // and a status. You must check Paylink's documentation for the exact payload structure.
    const { orderNumber, transactionStatus } = payload; 

    if (!orderNumber) {
      return NextResponse.json({ error: 'Missing orderNumber in payload' }, { status: 400 });
    }

    if (transactionStatus === 'paid' || transactionStatus === 'completed') {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({ status: 'paid', paid_at: new Date().toISOString() })
        .eq('payment_code', orderNumber) // Match based on the orderNumber we sent
        .select()
        .single()

      if (error) {
        console.error('Webhook: Supabase update error:', error)
        return NextResponse.json({ error: 'Failed to update payment status', details: error.message }, { status: 500 });
      }

      console.log(`Successfully updated payment ${orderNumber} to paid.`)
      // Here you could trigger other actions, like sending a confirmation email.

    } else {
      // Handle other statuses like 'failed' if needed
      console.log(`Received webhook for payment ${orderNumber} with status: ${transactionStatus}. No action taken.`);
    }

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error) {
    console.error('Webhook processing error:', error)
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
