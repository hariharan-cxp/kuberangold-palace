import Link from "next/link";
import { Icon } from "@/components/ui/icon";

const shoppingActions = [
  { id: "wishlist", label: "Wishlist", icon: "heart", message: "Your wishlist arrives with Palace customer accounts. Sign in to be ready for it." },
  { id: "bag", label: "Bag", icon: "bag", message: "Your shopping bag is empty. The Palace bag and checkout are coming soon." },
] as const;

export function ShoppingActions() {
  return (
    <>
      <nav aria-label="Shopping and account" className="sf-actions">
        <Link href="/#stores" className="sf-action sf-action--wide"><Icon name="store" /><span>Stores</span></Link>
        {shoppingActions.map(({ id, label, icon }) => (
          <button key={id} type="button" className="sf-action" popoverTarget={`sf-${id}-panel`} aria-label={label}>
            <Icon name={icon} />
            <span className="sf-action-label">{label}</span>
            <span className="sf-count" aria-hidden="true">0</span>
          </button>
        ))}
        <Link href="/account" className="sf-action" aria-label="My Palace account"><Icon name="user" /><span className="sf-action-label">Account</span></Link>
      </nav>
      {shoppingActions.map(({ id, label, message }) => (
        <aside key={id} className="sf-panel" id={`sf-${id}-panel`} popover="auto" aria-labelledby={`sf-${id}-title`}>
          <div className="sf-panel-head">
            <h2 id={`sf-${id}-title`}>{label === "Bag" ? "Shopping bag" : label}</h2>
            <button type="button" className="sf-icon-button" popoverTarget={`sf-${id}-panel`} popoverTargetAction="hide" aria-label={`Close ${label}`}>
              <Icon name="close" />
            </button>
          </div>
          <div className="sf-panel-empty">
            <Icon name={id === "bag" ? "bag" : "heart"} size={44} />
            <p>{message}</p>
            <Link href="/shop" className="sf-button">Continue shopping</Link>
          </div>
        </aside>
      ))}
    </>
  );
}
