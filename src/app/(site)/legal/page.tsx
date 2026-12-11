export default function LegalPage() {
  return (
    <section className="wrap max-w-3xl py-16 leading-relaxed">
      <h1 className="font-display text-5xl font-semibold">The small print</h1>
      <p className="mt-4 rounded-2xl bg-gold/20 p-4 text-sm font-semibold">
        Sample text. The restaurant’s solicitor or a template service should supply the final wording before launch.
      </p>

      <h2 id="terms" className="font-display mt-12 text-3xl font-semibold">Terms of sale</h2>
      <p className="mt-3">Your order is a contract once we accept it in the kitchen. Because food is perishable and made to order, the 14-day cancellation right under the Consumer Contracts Regulations does not apply. If something is wrong with your food, tell us within 24 hours and we’ll refund or replace it. Prices include VAT.</p>

      <h2 id="privacy" className="font-display mt-12 text-3xl font-semibold">Privacy policy</h2>
      <p className="mt-3">We use your name, phone, email and address only to make and deliver your order, under UK GDPR. Card payments are handled by Stripe; we never see or store your card number. We only send marketing emails if you tick the box at checkout. You can ask us for a copy of your data, or for it to be deleted, at any time.</p>

      <h2 id="cookies" className="font-display mt-12 text-3xl font-semibold">Cookies</h2>
      <p className="mt-3">This site stores your basket in your browser so it survives a refresh. It sets no advertising or tracking cookies. If analytics are added later, they will ask for your consent first.</p>
    </section>
  );
}
