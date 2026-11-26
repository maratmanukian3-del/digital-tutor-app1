import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthDialog } from "@/components/AuthDialog";
export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Вход в Digital Tutor — аккаунт репетитора" },
      {
        name: "description",
        content: "Вход, регистрация и восстановление пароля аккаунта Digital Tutor.",
      },
      { property: "og:title", content: "Вход в Digital Tutor" },
      {
        property: "og:description",
        content: "Войдите в свой аккаунт репетитора или восстановите пароль.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});
function AuthPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Link to="/" className="p-6 font-display text-xl">
        Digital Tutor
      </Link>
      <AuthDialog
        onClose={() => {
          void navigate({ to: "/" });
        }}
      />
    </div>
  );
}
