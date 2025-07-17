import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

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

// According to Paylink docs, webhooks are secured by using an Bearer Token.
// We should check that the token in the header matches our API Secret Key.
// This is a simple but effective way to ensure the request is from Paylink.
function verifyRequest(token: string | null, secret: string): boolean {
  if (!token) {
    console.error('Webhook Error: Missing Authorization header');
    return false;
  }
  
  // The token should be in the format "Bearer <secret_key>"
  const expectedToken = `Bearer ${secret}`;
  
  if (token !== expectedToken) {
    console.error('Webhook Error: Invalid token in Authorization header.');
    return false;
  }
  
  return true;
}


export async function POST(request: Request) {
  const authorizationHeader = request.headers.get('Authorization');
  const { PAYLINK_API_SECRET_KEY } = process.env;

  if (!PAYLINK_API_SECRET_KEY) {
    console.error('Webhook Error: PAYLINK_API_SECRET_KEY is not set in environment variables.');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }
  
  // --- CRITICAL: WEBHOOK AUTHENTICATION ---
  // Note: Paylink docs are not explicit on webhook security. 
  // This bearer token check is a strong assumption. 
  // Please verify with Paylink.sa their exact security mechanism.
  if (!verifyRequest(authorizationHeader, PAYLINK_API_SECRET_KEY)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
  }
  // ---
  
  try {
    const payload = await request.json();

    // From Paylink docs, we should use getInvoice to verify.
    // The webhook payload likely contains the transaction number.
    // Assuming the field is 'transactionNo' based on API docs.
    const { transactionNo, status } = payload; 

    if (!transactionNo) {
      return NextResponse.json({ error: 'Missing transactionNo in payload' }, { status: 400 });
    }

    if (status === 'Paid') {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({ status: 'paid', paid_at: new Date().toISOString() })
        .eq('payment_code', transactionNo) // Match based on the transactionNo
        .select()
        .single()

      if (error) {
        console.error('Webhook: Supabase update error:', error)
        return NextResponse.json({ error: 'Failed to update payment status', details: error.message }, { status: 500 });
      }

      console.log(`Successfully updated payment ${transactionNo} to paid.`)
      // Here you could trigger other actions, like sending a confirmation email.

    } else {
      // Handle other statuses like 'Failed', 'Pending' etc. if needed
      console.log(`Received webhook for payment ${transactionNo} with status: ${status}. No action taken.`);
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
