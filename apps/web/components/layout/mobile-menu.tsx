import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { shopCategories, storefrontImage } from "@/content/home-merchandising";
import { navigation } from "@/content/navigation";

export function MobileMenu() {
  return (
    <aside id="sf-drawer" popover="auto" className="sf-drawer" aria-label="Menu">
      <div className="sf-drawer-head">
        <Link href="/account" className="sf-drawer-account"><Icon name="user" />Sign in / My Palace</Link>
        <button type="button" className="sf-icon-button" popoverTarget="sf-drawer" popoverTargetAction="hide" aria-label="Close menu">
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label="Mobile categories">
        {navigation.map((item) => item.mega
          ? <details key={item.label} className="sf-drawer-group">
              <summary>{item.label}<Icon name="chevronDown" size={16} /></summary>
              <ul>
                <li><Link href={item.href}>View all</Link></li>
                {shopCategories.map((category) => <li key={category.slug}>
                  <Link href={`${item.mega!.base}category=${category.slug}`}>
                    <Image src={storefrontImage(category.image)} alt="" width={36} height={36} />{category.name}
                  </Link>
                </li>)}
              </ul>
            </details>
          : <Link key={item.label} href={item.href} className="sf-drawer-link">{item.label}</Link>)}
      </nav>
    </aside>
  );
}
