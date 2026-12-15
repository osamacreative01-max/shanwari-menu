import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";
import { clerkEnabled } from "@/lib/clerk";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  if (!clerkEnabled) return <>{children}</>;
  return (
    <ClerkProvider localization={frFR} appearance={{ variables: { colorPrimary: "#ca0e04", borderRadius: "0.9rem" } }}>
      {children}
    </ClerkProvider>
  );
}
