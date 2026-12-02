import { CustomerAuthCard } from "@/components/account/customer-auth-card";

export const metadata = { title: "Change your password", robots: { index: false, follow: false } };

export default function ChangePasswordPage() {
  return <CustomerAuthCard mode="change" next="/account" />;
}
