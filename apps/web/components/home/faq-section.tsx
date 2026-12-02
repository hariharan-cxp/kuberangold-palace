import { Icon } from "@/components/ui/icon";

const faqs = [
  ["How do I sign in to Kuberangold Palace?", "Use your mobile number. We send a one-time code to verify it, so there is no password to remember."],
  ["Can I pay with my KuberanGold INR Wallet?", "If your Palace account is linked to a KuberanGold account with the same verified mobile number, you will be able to use available wallet funds for eligible purchases once wallet payment is ready. Everyone else pays through our secure payment gateway."],
  ["How do I find the right ring size?", "Each ring lists the sizes it is made in. Choose your size on the product page to see its exact price, weight and availability."],
  ["How is the price of a piece worked out?", "Product pages show the price for each size. Where available, open the price breakdown to see metal, making, stone and tax charges."],
] as const;

export function FaqSection() {
  return (
    <section id="faq" className="sf-section sf-width sf-about" aria-labelledby="sf-about-title">
      <div>
        <h2 id="sf-about-title">Buy Gold and Silver Jewellery Online at Kuberangold Palace</h2>
        <p>Kuberangold Palace brings gold, diamond and silver jewellery to your door. Browse rings, earrings, necklaces, chains, pendants and bangles, compare sizes and prices on every product, and sign in with your mobile number to keep track of what you love.</p>
      </div>
      <div>
        <h2 className="sf-faq-title">Frequently Asked Questions</h2>
        {faqs.map(([question, answer]) => (
          <details key={question} className="sf-faq">
            <summary>{question}<Icon name="chevronDown" size={18} /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
