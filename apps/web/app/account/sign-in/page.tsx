import { CustomerAuthCard } from "@/components/account/customer-auth-card";

export const metadata = { title: "Sign in to My Palace" };

export default async function CustomerSignInPage({ searchParams }: { searchParams: Promise<{ next?: string; method?: string }> }) {
  const { next, method } = await searchParams;
  return <CustomerAuthCard mode={method === "otp" ? "signin-otp" : "signin"} next={next} />;
}
