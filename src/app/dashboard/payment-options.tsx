'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { CheckCircle, Copy, CreditCard, Loader2, Clock } from 'lucide-react'
import { processPayment } from './actions'
import type { Payment } from './page'
import { useToast } from '@/hooks/use-toast'

type PaymentTier = {
  term: number
  title: string
  price: string
  description: string
}

const tiers: PaymentTier[] = [
  { term: 1, title: 'Term 1', price: '99 SAR', description: 'Access to first term materials.' },
  { term: 2, title: 'Term 2', price: '99 SAR', description: 'Access to second term materials.' },
  { term: 3, title: 'Term 3', price: '190 SAR', description: 'Access to final term materials.' },
]

export default function PaymentOptions({ payments }: { payments: Payment[] }) {
  const [loadingTerm, setLoadingTerm] = useState<number | null>(null)
  const { toast } = useToast()

  const paidTerms = payments.filter(p => p.status === 'paid').map(p => p.term)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: 'Copied to clipboard!',
      description: 'The payment code has been copied.',
    })
  }
  
  const handlePayment = async (term: number) => {
    setLoadingTerm(term);
    try {
      // The processPayment action will handle redirection
      await processPayment(term)
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Payment Error',
        description: error instanceof Error ? error.message : 'An unknown error occurred.',
      });
    } finally {
      setLoadingTerm(null);
    }
  }

  const getPaymentForTerm = (term: number) => payments.find(p => p.term === term)

  const canPayForTerm = (term: number) => {
    if (term === 1) return true
    // You can pay for term N if you have paid for term N-1
    return paidTerms.includes(term - 1)
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {tiers.map(tier => {
        const payment = getPaymentForTerm(tier.term)
        const isPaid = payment?.status === 'paid'
        const isPending = payment?.status === 'pending'
        const hasExistingPayment = !!payment
        const canPay = !hasExistingPayment && canPayForTerm(tier.term)
        const isLoading = loadingTerm === tier.term

        return (
          <Card key={tier.term} className={isPaid ? 'border-primary' : canPay ? '' : 'bg-muted/50'}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{tier.title}</CardTitle>
                {isPaid && <CheckCircle className="h-6 w-6 text-primary" />}
                {isPending && <Clock className="h-6 w-6 text-yellow-500" />}
              </div>
              <CardDescription>{tier.price}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{tier.description}</p>
              {isPaid ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold">Your Unique Code:</p>
                  <div className="flex items-center gap-2">
                    <pre className="text-xs p-2 bg-muted rounded-md flex-grow overflow-x-auto">
                      <code>{payment.payment_code}</code>
                    </pre>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(payment.payment_code)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : isPending ? (
                 <div className="flex items-center justify-center p-4 bg-yellow-100/50 rounded-md">
                   <p className="text-sm font-semibold text-yellow-700">Payment pending confirmation...</p>
                 </div>
              ) : (
                <form action={() => handlePayment(tier.term)}>
                  <Button className="w-full" disabled={!canPay || isLoading}>
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="mr-2 h-4 w-4" />
                    )}
                    {isLoading ? 'Processing...' : 'Pay Now'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
