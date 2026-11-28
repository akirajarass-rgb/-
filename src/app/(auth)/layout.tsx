import { Logo } from "@/components/layout/logo";

/*
  (auth) — «группа маршрутов». Скобки значат, что папка не попадает в адрес:
  страница лежит в (auth)/login, а открывается по /login.
  Группа нужна, чтобы у экранов входа был свой общий каркас.
*/
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="mb-8">
        <Logo />
      </div>
      <div className="w-full max-w-sm animate-fade-in rounded-2xl border border-line/60 bg-surface p-6 sm:p-7">
        {children}
      </div>
    </div>
  );
}
