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

  // Insert payment record into the database
  const { error } = await supabase.from('payments').insert({
    user_id: user.id,
    term,
    amount,
    payment_code: paymentCode,
  })

  if (error) {
    // It's possible the user already paid. We can ignore duplicate errors for now
    // and just redirect them to the payment link.
    if (error.code !== '23505') { // 23505 is unique_violation
       console.error('Supabase error:', error.message)
       throw new Error(`Failed to process payment record. Please try again.`)
    }
  }

  // Revalidate the dashboard path to show new payment info after redirection
  revalidatePath('/dashboard')
  
  const paymentUrl = paylinkUrls[term]
  if (!paymentUrl) {
    throw new Error('Payment link not configured for this term.')
  }
  
  // Redirect to the payment link
  redirect(paymentUrl)
}