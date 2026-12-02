import { CustomerAuthCard } from "@/components/account/customer-auth-card";

export const metadata = { title: "Reset your password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <CustomerAuthCard mode="reset" next={(await searchParams).next} />;
}
