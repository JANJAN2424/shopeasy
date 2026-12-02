import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "../../components/auth-form";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  return (
    <Suspense fallback={<AuthForm mode="login" />}>
      <LoginForm searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginForm({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;

  return (
    <AuthForm
      mode="login"
      orderProduct={typeof params.product === "string" ? params.product : undefined}
    />
  );
}
