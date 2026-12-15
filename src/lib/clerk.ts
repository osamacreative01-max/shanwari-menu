/**
 * Clerk sign-in is on when its publishable key is set (Vercel env).
 * Without the keys the site keeps working: guests order as before and the
 * dashboard falls back to the staff password.
 */
export const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
