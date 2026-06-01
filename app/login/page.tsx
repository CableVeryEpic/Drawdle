import { AuthForm } from "../../components/auth/AuthForm";
import { createClient } from "../../utils/supabase/server";

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <header>
        <h1>LOGIN</h1>
      </header>
      <main>
        <AuthForm userEmail={user?.email} />
      </main>
    </>
  );
}
