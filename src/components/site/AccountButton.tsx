"use client";

import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import { Receipt, User } from "lucide-react";
import { clerkEnabled } from "@/lib/clerk";

/** Customer sign-in in the header. Hidden when Clerk isn't set up. */
export default function AccountButton() {
  if (!clerkEnabled) return null;
  return (
    <>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button className="grid h-11 w-11 place-items-center rounded-full border border-line transition hover:border-ember hover:text-ember" aria-label="Se connecter">
            <User className="h-5 w-5" />
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton appearance={{ elements: { avatarBox: "h-10 w-10" } }}>
          <UserButton.MenuItems>
            <UserButton.Link label="Mes commandes" labelIcon={<Receipt className="h-4 w-4" />} href="/compte" />
          </UserButton.MenuItems>
        </UserButton>
      </Show>
    </>
  );
}
