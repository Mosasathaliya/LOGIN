'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

// A simple function to generate a random 20-digit code
function generatePaymentCode() {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let result = ''
  for (let i = 0; i < 20; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// A map of term prices
const termPrices: { [key: number]: number } = {
  1: 99,
  2: 99,
  3: 190,
}

/**
 * Gets an authentication token from the Paylink API.
 * In a high-traffic production app, you might cache this token until it expires.
 * For simplicity here, we're fetching a new one for each payment process.
 */
async function getPaylinkAuthToken() {
  const { PAYLINK_API_BASE_URL, PAYLINK_APP_ID, PAYLINK_API_SECRET_KEY } = process.env;

  if (!PAYLINK_API_BASE_URL || !PAYLINK_APP_ID || !PAYLINK_API_SECRET_KEY) {
    throw new Error('Paylink API credentials are not fully configured in environment variables.');
  }

  const response = await fetch(`${PAYLINK_API_BASE_URL}/api/auth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      'apiId': PAYLINK_APP_ID,
      'secretKey': PAYLINK_API_SECRET_KEY,
      'persistToken': false, // Get a 30-minute token
    }),
  });
  
  const data = await response.json();

  if (!response.ok || !data.id_token) {
    console.error('Paylink Auth Error:', data);
    throw new Error('Failed to authenticate with payment provider.');
  }

  return data.id_token;
}


async function createPaylinkTransaction(amount: number, orderNumber: string, userEmail: string, userName: string) {
  const { PAYLINK_API_BASE_URL, NEXT_PUBLIC_BASE_URL } = process.env;

  const baseUrl = NEXT_PUBLIC_BASE_URL || 'http://localhost:9002';
  
  if (!baseUrl.startsWith('https')) {
    console.warn(`
****************************************************************************************
** WARNING: Your NEXT_PUBLIC_BASE_URL is not using HTTPS or is not set.              **
** The Paylink webhook will fail to connect to a local development server.            **
** For end-to-end testing, deploy your app or use a tunneling service like ngrok.     **
****************************************************************************************
    `);
  }

  // 1. Get the auth token first
  const authToken = await getPaylinkAuthToken();

  // 2. Use the token to create the invoice
  const response = await fetch(`${PAYLINK_API_BASE_URL}/api/addInvoice`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      'amount': amount,
      'orderNumber': orderNumber, // Using our payment_code as the orderNumber
      'callBackUrl': `${baseUrl}/dashboard`, // URL user returns to
      'webhookUrl': `${baseUrl}/api/payment-webhook`, // The webhook URL Paylink will call
      'clientName': userName || userEmail,
      'clientEmail': userEmail,
      'products': [
        {
          "title": `Payment for Term`,
          "price": amount,
          "qty": 1
        }
      ]
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.url) {
    console.error('Paylink API Error:', data);
    throw new Error(data.message?.join(', ') || 'Failed to create payment link.');
  }

  return data.url;
}


export async function processPayment(term: number) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/')
  }
  
  const { data: profile } = await supabase
    .from("profiles")
    .select("id_number")
    .eq("id", user.id)
    .single();

  const paymentCode = generatePaymentCode()
  const amount = termPrices[term]

  if (!amount) {
    throw new Error('Invalid term specified.')
  }

  // Insert payment record with 'pending' status
  const { error } = await supabase.from('payments').insert({
    user_id: user.id,
    term,
    amount,
    payment_code: paymentCode,
    status: 'pending',
  })

  if (error) {
     if (error.code === '23505') { // unique_violation
        // This could mean they have a pending or paid payment.
        // We'll let the client side handle the UI, but we won't block redirection.
     } else {
       console.error('Supabase error:', error.message)
       throw new Error(`Failed to create payment record. Please try again.`)
     }
  }

  // Revalidate the dashboard path to show the new pending payment
  revalidatePath('/dashboard')
  
  try {
    const paymentUrl = await createPaylinkTransaction(amount, paymentCode, user.email!, profile?.id_number || 'User');
    redirect(paymentUrl);
  } catch (error) {
    console.error("Failed to process payment:", error);
    // Note: This redirect might not be visible if an error is thrown.
    // The client-side will show a toast message.
    throw new Error('Could not connect to payment provider. Please try again later.');
  }

}
