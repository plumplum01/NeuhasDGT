import type { ReactNode } from "react";
import logo from "../mark.svg";

export function Masthead({
  onHome,
  children,
}: {
  onHome: () => void;
  children: ReactNode;
}) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-8">
        <button
          data-action="home"
          onClick={onHome}
          className="flex items-center gap-2 text-[16px] font-bold tracking-tight sm:text-lg"
        >
          <img className="size-6 sm:size-7" src={logo} alt="" />
          뉴하스 타임즈
        </button>
        <nav
          className="flex items-center gap-0.5 sm:gap-2"
          aria-label="주 메뉴"
        >
          {children}
        </nav>
      </div>
    </header>
  );
}
