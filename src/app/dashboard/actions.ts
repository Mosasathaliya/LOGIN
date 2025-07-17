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

// A map of placeholder PayLink.sa URLs.
// Replace these with your actual payment links.
const paylinkUrls: { [key: number]: string } = {
  1: 'https://your-paylink-url/term1',
  2: 'https://your-paylink-url/term2',
  3: 'https://your-paylink-url/term3',
}

export async function processPayment(term: number) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/')
  }

  const paymentCode = generatePaymentCode()
  const amount = termPrices[term]

  if (!amount) {
    throw new Error('Invalid term specified.')
  }

  // Insert payment record with 'pending' status
  const { data, error } = await supabase.from('payments').insert({
    user_id: user.id,
    term,
    amount,
    payment_code: paymentCode,
    status: 'pending',
  }).select().single()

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
  
  const paymentUrl = paylinkUrls[term]
  if (!paymentUrl) {
    throw new Error('Payment link not configured for this term.')
  }
  
  // Redirect to the payment link
  redirect(paymentUrl)
}
