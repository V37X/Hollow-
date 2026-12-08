import { findByProps, findByStoreName } from "@vendetta/metro";

const UserStore = findByStoreName("UserStore");
const TokenManager = findByProps("getToken");

// Keep the existing plugin-local session format so old saved accounts remain usable.
// Tokens are only consumed by Discord's switch API and are never returned to the UI.
export function addCurrentAccount(storage) {
  const user = UserStore?.getCurrentUser?.();
  const token = TokenManager?.getToken?.();
  if (!user?.id || !user.username || !token) {
    return { error: "Sign in with Discord first, then try again." };
  }

  if (storage.accounts[user.id]) return { exists: true, account: storage.accounts[user.id] };

  const account = {
    id: user.id,
    username: user.username,
    discriminator: user.discriminator || "0",
    avatar: user.avatar || null,
    displayName: user.globalName || user.global_name || user.username,
    token,
    addedAt: Date.now(),
  };
  storage.accounts[user.id] = account;
  storage.accountOrder = [...new Set([...(storage.accountOrder || []), user.id])];
  return { account };
}

export async function switchAccount(account) {
  if (!account?.token) throw new Error("Saved session is unavailable");
  const auth = findByProps("login", "logout", "switchAccountToken");
  if (typeof auth?.switchAccountToken !== "function") throw new Error("Account switch is unavailable");
  await auth.switchAccountToken(account.token);
}
