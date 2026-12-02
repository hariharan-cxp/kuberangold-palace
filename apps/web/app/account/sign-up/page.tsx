import { CustomerAuthCard } from "@/components/account/customer-auth-card";

export const metadata = { title: "Create a Palace account" };

export default async function CustomerSignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <CustomerAuthCard mode="signup" next={(await searchParams).next} />;
}
