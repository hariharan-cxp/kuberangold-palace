const trigger = document.querySelector(".header-menu-trigger");
if (trigger) {
  const menu = document.createElement("nav");
  menu.className = "palace-mobile-links";
  menu.id = "palace-mobile-links";
  menu.hidden = true;
  menu.setAttribute("aria-label", "Shop navigation");
  for (const [label, href] of [["Gold jewellery", "/collections?q=Gold#collection"], ["Silver jewellery", "/collections?q=Silver#collection"], ["All jewellery", "/collections#collection"], ["Sign in", "/account/sign-in"]]) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    menu.append(link);
  }
  trigger.setAttribute("aria-controls", menu.id);
  document.body.prepend(menu);
  trigger.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
    trigger.setAttribute("aria-expanded", String(!menu.hidden));
  });
}

for (const container of document.querySelectorAll(".header-account-trigger, ._39NZPq_mobileNavItem")) {
  if (!container.matches(".header-account-trigger") && container.textContent.trim() !== "My Account") continue;
  const link = document.createElement("a");
  link.href = "/account/sign-in";
  link.className = container.className;
  link.setAttribute("aria-label", "Sign in to Kuberangold Palace");
  link.append(...container.childNodes);
  container.replaceWith(link);
}
