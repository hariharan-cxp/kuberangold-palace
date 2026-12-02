import { SectionHeading } from "@/components/home/section-heading";
import { Icon } from "@/components/ui/icon";

const faqs = [
  ["How do I sign in to Kuberangold Palace?", "Sign in with your mobile number and password, or choose Sign in with OTP and we will send a one-time code to your mobile."],
  ["Can I pay with my KuberanGold Wallet?", "If your Palace account is linked to a KuberanGold account with the same verified mobile number, you will be able to use available wallet funds for eligible purchases once wallet payment is ready. Everyone else pays through our secure payment gateway."],
  ["How do I find the right ring size?", "Each ring lists the sizes it is made in. Choose your size on the product page to see its exact price, weight and availability."],
  ["How is the price of a piece worked out?", "Product pages show the price for each size. Where available, open the price breakdown to see metal, making, stone and tax charges."],
] as const;

/** Common questions, centred under a section heading like the rest of the homepage. */
export function FaqSection() {
  return (
    <section id="faq" className="sf-section sf-width sf-faq-section" aria-labelledby="sf-faq-title">
      <SectionHeading id="sf-faq-title" eyebrow="Help" title="Frequently Asked Questions" />
      <div className="sf-faq-list">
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
