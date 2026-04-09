import { getStripeSync } from './stripeClient';
import { storage } from './storage';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string, uuid: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature, uuid);

    let event;
    try {
      event = JSON.parse(payload.toString());
    } catch (err) {
      console.error('Failed to parse webhook payload:', err);
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data?.object;
      const paymentLinkId = session?.metadata?.paymentLinkId;

      if (paymentLinkId) {
        try {
          const participant = await storage.getParticipantByPaymentLink(paymentLinkId);
          if (participant && participant.status !== 'paid') {
            await storage.updateParticipantStatus(paymentLinkId, 'paid');

            const bill = await storage.getPaymentBill(participant.billId);
            if (bill && bill.userId) {
              await storage.createTransaction({
                userId: bill.userId,
                type: 'payment_received',
                amount: participant.amount,
                description: `Payment from ${participant.name} for ${bill.title}`,
                relatedBillId: bill.id,
                paymentMethod: 'card',
                status: 'completed',
              });
            }

            console.log(`Webhook: Marked participant ${participant.name} (${paymentLinkId}) as paid`);
          }
        } catch (err) {
          console.error('Error processing checkout.session.completed:', err);
        }
      }
    }
  }
}
