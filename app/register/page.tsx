import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "../../components/auth-form";

export const metadata: Metadata = {
  title: "Create an account",
};

export default function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  return (
    <Suspense fallback={<AuthForm mode="register" />}>
      <RegisterForm searchParams={searchParams} />
    </Suspense>
  );
}

async function RegisterForm({
  searchParams,
}: Pick<PageProps<"/register">, "searchParams">) {
  const params = await searchParams;

  return (
    <AuthForm
      mode="register"
      orderProduct={typeof params.product === "string" ? params.product : undefined}
    />
  );
}
