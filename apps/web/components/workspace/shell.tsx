"use client";

import Link from "next/link";
import { BrandIcon, BrandLogo } from "@/components/workspace/brand";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, ChevronRight, ExternalLink, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { navIcons } from "@/components/workspace/icons";
import { Toaster } from "@/components/workspace/toast";
import { allSections, segmentLabels, type NavIconName } from "@/lib/staff/navigation";
import { staffSignOut } from "@/lib/staff/staff-actions";

export type ShellSection = { href: string; label: string; icon: NavIconName; search?: string; badge?: number; badgeTone?: "critical" };
export type ShellGroup = { title: string; sections: ShellSection[] };
export type ShellMember = { name: string; email: string; role: string; reference: string };
export type ShellShortcut = { href: string; label: string; icon: NavIconName };

const initials = (name: string) => name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
const isCurrent = (path: string, href: string) => href === "/staff" ? path === "/staff" : path === href || path.startsWith(href + "/");

/**
 * The staff workspace frame: grouped sidebar (collapsible to an icon rail on a laptop, a rail on tablets and a drawer on phones),
 * a top bar with breadcrumbs, Quick find and the profile menu, and the page content.
 */
export function WorkspaceShell({ groups, member, shortcuts = [], children }: { groups: ShellGroup[]; member: ShellMember; shortcuts?: ShellShortcut[]; children: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [finding, setFinding] = useState(false);
  useEffect(() => { setCollapsed(localStorage.getItem("ws-sidebar") === "collapsed"); }, []);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setFinding(true); }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const toggle = useCallback(() => {
    if (window.matchMedia("(min-width: 1200px)").matches) {
      setCollapsed((value) => { localStorage.setItem("ws-sidebar", value ? "expanded" : "collapsed"); return !value; });
    } else setOpen((value) => !value);
  }, []);
  const sections = groups.flatMap((group) => group.sections);
  const crumbs = useMemo(() => breadcrumbs(path), [path]);
  return <div className="ws-app" data-collapsed={collapsed} data-open={open}>
    <a className="ws-visually-hidden" href="#ws-content">Skip to content</a>
    <aside className="ws-sidebar" aria-label="Workspace">
      <Link className="ws-sidebar-brand" href="/staff" aria-label="Kuberangold Palace staff workspace: overview">
        <span className="ws-brand-mark"><BrandIcon /></span>
        <span className="ws-brand-text"><BrandLogo width={168} priority /></span>
      </Link>
      <nav className="ws-sidebar-nav" aria-label="Sections">
        {groups.map((group) => <div key={group.title || "home"}>
          {group.title && <p className="ws-nav-title"><span>{group.title}</span></p>}
          <ul className="ws-nav-group">
            {group.sections.map((section) => {
              const Icon = navIcons[section.icon];
              return <li key={section.href}>
                <Link className="ws-nav-item" href={section.href} aria-current={isCurrent(path, section.href) ? "page" : undefined} data-tip={section.label}>
                  <Icon aria-hidden /><span className="ws-nav-label">{section.label}</span>
                  {!!section.badge && <span className="ws-nav-badge" data-tone={section.badgeTone} aria-label={section.badge + " waiting"}>{section.badge > 99 ? "99+" : section.badge}</span>}
                </Link>
              </li>;
            })}
          </ul>
        </div>)}
      </nav>
      <div className="ws-sidebar-foot">
        <form action={staffSignOut}>
          <button type="submit" className="ws-icon-btn ws-sidebar-signout" aria-label="Sign out" data-tip="Sign out">
            <LogOut aria-hidden /><span>Sign out</span>
          </button>
        </form>
        <button type="button" className="ws-icon-btn ws-sidebar-toggle" onClick={toggle} aria-label={collapsed || !open ? "Expand sidebar" : "Collapse sidebar"}
          data-tip={collapsed ? "Expand" : "Collapse"}>
          {collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
        </button>
      </div>
    </aside>
    <div className="ws-scrim" onClick={() => setOpen(false)} aria-hidden />
    <div className="ws-main-col">
      <header className="ws-topbar">
        <button type="button" className="ws-icon-btn ws-icon-btn--lg ws-menu-button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
          <Menu aria-hidden />
        </button>
        <ol className="ws-crumbs" aria-label="Breadcrumb">
          {crumbs.map((crumb, index) => <li key={crumb.href}>
            {index > 0 && <ChevronRight aria-hidden />}
            {index < crumbs.length - 1 ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
          </li>)}
        </ol>
        <span className="ws-topbar-title">{crumbs.at(-1)?.label}</span>
        <button type="button" className="ws-find-trigger" onClick={() => setFinding(true)} aria-label="Quick find (Ctrl K)">
          <Search aria-hidden /><span>Find a reference or page</span><kbd className="ws-kbd">⌘K</kbd>
        </button>
        <ProfileMenu member={member} shortcuts={shortcuts} onFind={() => setFinding(true)} />
      </header>
      <main className="ws-main" id="ws-content" tabIndex={-1}>{children}</main>
    </div>
    <QuickFind open={finding} onClose={() => setFinding(false)} sections={sections} />
    <Toaster />
  </div>;
}

function breadcrumbs(path: string) {
  const parts = path.split("/").filter(Boolean).slice(1);
  const crumbs = [{ href: "/staff", label: "Overview" }];
  let href = "/staff";
  for (const part of parts) {
    href += "/" + part;
    const section = allSections.find((s) => s.href === href);
    const decoded = decodeURIComponent(part);
    crumbs.push({ href, label: section?.label ?? segmentLabels[part] ?? (href === "/staff/shipping/all" ? "All other PIN codes" : decoded) });
  }
  return crumbs.length > 1 ? crumbs.slice(1) : crumbs;
}

function ProfileMenu({ member, shortcuts, onFind }: { member: ShellMember; shortcuts: ShellShortcut[]; onFind: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  return <div className="ws-profile" ref={root}>
    <button type="button" className="ws-profile-button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}
      aria-label={"Account: " + member.name}>
      <span className="ws-avatar" aria-hidden>{initials(member.name)}</span>
      <span className="ws-profile-name"><strong>{member.name}</strong><span>{member.role}</span></span>
      <ChevronDown aria-hidden />
    </button>
    {open && <div className="ws-menu" role="menu">
      <div className="ws-menu-head">
        <span className="ws-avatar ws-avatar--lg" aria-hidden>{initials(member.name)}</span>
        <div><strong>{member.name}</strong>{member.name !== member.email && <span>{member.email}</span>}<span>{member.role} · {member.reference}</span></div>
      </div>
      <hr />
      <p className="ws-menu-label">Shortcuts</p>
      <button type="button" className="ws-menu-item" role="menuitem" onClick={() => { setOpen(false); onFind(); }}>
        <Search aria-hidden />Quick find<kbd className="ws-kbd">⌘K</kbd></button>
      {shortcuts.map(({ href, label, icon }) => {
        const Icon = navIcons[icon];
        return <Link key={href} className="ws-menu-item" role="menuitem" href={href}><Icon aria-hidden />{label}</Link>;
      })}
      <a className="ws-menu-item" role="menuitem" href="/" target="_blank" rel="noopener"><ExternalLink aria-hidden />View storefront</a>
      <hr />
      <Link className="ws-menu-item" role="menuitem" href="/staff/password"><KeyRound aria-hidden />Change password</Link>
      <hr />
      <form action={staffSignOut}><button className="ws-menu-item" role="menuitem"><LogOut aria-hidden />Sign out</button></form>
    </div>}
  </div>;
}

const references: [RegExp, (value: string) => string, string][] = [
  [/^KP-ORD-\d+$/i, (v) => "/staff/orders/" + v, "Open order"],
  [/^KP-RET-\d+$/i, (v) => "/staff/returns/" + v, "Open return"],
  [/^KP-REF-\d+$/i, (v) => "/staff/refunds/" + v, "Open refund"],
  [/^KP-PAY-\d+$/i, (v) => "/staff/payments?tab=all&query=" + v, "Find payment"],
  [/^KP-GRN-\d+$/i, (v) => "/staff/stock-receipts/" + v, "Open stock receipt"],
  [/^KP-VEN-\d+$/i, (v) => "/staff/vendors/" + v, "Open vendor"],
  [/^KP-STF-\d+$/i, (v) => "/staff/team/" + v, "Open staff member"],
  [/^KP-CUS-\d+$/i, (v) => "/staff/customers/" + v, "Open customer"],
  [/^KP-CUS-\d+$/i, (v) => "/staff/orders?query=" + v, "Orders for customer"],
  [/^[1-9]\d{5}$/, (v) => "/staff/shipping/" + v, "Open PIN code"],
];
const referenceSection: Record<string, string> = { "Open order": "/staff/orders", "Open return": "/staff/returns", "Open refund": "/staff/refunds",
  "Find payment": "/staff/payments", "Open stock receipt": "/staff/stock-receipts", "Open vendor": "/staff/vendors", "Open staff member": "/staff/team",
  "Open customer": "/staff/customers", "Orders for customer": "/staff/orders", "Open PIN code": "/staff/shipping" };

/** Quick find (⌘K / Ctrl K): type a reference to open it, a word to search a section, or a section name to go there. */
function QuickFind({ open, onClose, sections }: { open: boolean; onClose: () => void; sections: ShellSection[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) { setQuery(""); setActive(0); dialog.showModal(); }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const allowed = new Set(sections.map((s) => s.href));
  const value = query.trim();
  const results: { href: string; label: string; hint: string; icon: NavIconName }[] = [];
  if (value) {
    for (const [pattern, href, label] of references) {
      if (pattern.test(value) && allowed.has(referenceSection[label]!)) {
        const section = sections.find((s) => s.href === referenceSection[label])!;
        results.push({ href: href(value.toUpperCase()), label: `${label} ${value.toUpperCase()}`, hint: section.label, icon: section.icon });
      }
    }
    for (const section of sections) {
      if (section.label.toLowerCase().includes(value.toLowerCase())) results.push({ href: section.href, label: "Go to " + section.label, hint: "Section", icon: section.icon });
    }
    for (const section of sections.filter((s) => s.search)) {
      results.push({ href: `${section.href}?${section.search}=${encodeURIComponent(value)}`, label: `Search ${section.label.toLowerCase()} for “${value}”`, hint: section.label, icon: section.icon });
    }
  } else {
    for (const section of sections) results.push({ href: section.href, label: section.label, hint: "Section", icon: section.icon });
  }
  const go = (href: string) => { onClose(); router.push(href); };
  return <dialog ref={ref} className="ws-find" aria-label="Quick find" onClose={onClose} onCancel={onClose}
    onClick={(event) => { if (event.target === ref.current) onClose(); }}>
    <div className="ws-find-input">
      <Search aria-hidden />
      <input autoFocus value={query} placeholder="KP-ORD-000100, a SKU, a name or a section" aria-label="Find" role="combobox" aria-expanded="true"
        aria-controls="ws-find-results" aria-activedescendant={results[active] ? "ws-find-" + active : undefined}
        onChange={(event) => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
          if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
          if (event.key === "Enter" && results[active]) { event.preventDefault(); go(results[active].href); }
        }} />
      <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
    </div>
    <ul className="ws-find-list" id="ws-find-results" role="listbox">
      {results.slice(0, 12).map((result, index) => {
        const Icon = navIcons[result.icon];
        return <li key={result.href + index} role="presentation">
          <a id={"ws-find-" + index} role="option" aria-selected={index === active} href={result.href} onMouseEnter={() => setActive(index)}
            onClick={(event) => { event.preventDefault(); go(result.href); }}>
            <Icon aria-hidden />{result.label}<small>{result.hint}</small>{index === active && <ArrowRight aria-hidden />}
          </a>
        </li>;
      })}
    </ul>
    <p className="ws-find-hint">↑ ↓ to move · Enter to open · Esc to close</p>
  </dialog>;
}
