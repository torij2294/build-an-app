import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const endpoint = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = (
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
)?.trim();
export const configured = Boolean(
  endpoint &&
    key &&
    !key.startsWith("sb_secret_") &&
    /^https?:\/\//.test(endpoint),
);
// An interrupted session write never points to a partial token. Each segment is below the keychain item limit.
const secure = {
  async getItem(name: string) {
    const head = await SecureStore.getItemAsync(name);
    if (!head || !head.startsWith("v2:")) return head;
    const [, id, count] = head.split(":");
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, i) =>
        SecureStore.getItemAsync(name + "." + id + "." + i),
      ),
    );
    return parts.some((p) => p === null)
      ? null
      : decodeURIComponent(parts.join(""));
  },
  async discard(name: string, head: string | null) {
    if (!head?.startsWith("v2:")) return;
    const [, id, count] = head.split(":");
    await Promise.all(
      Array.from({ length: Number(count) }, (_, i) =>
        SecureStore.deleteItemAsync(name + "." + id + "." + i),
      ),
    );
  },
  async setItem(name: string, value: string) {
    const old = await SecureStore.getItemAsync(name);
    const id = String(Date.now());
    const parts = encodeURIComponent(value).match(/.{1,1600}/g) ?? [""];
    await Promise.all(
      parts.map((v, i) =>
        SecureStore.setItemAsync(name + "." + id + "." + i, v),
      ),
    );
    await SecureStore.setItemAsync(name, "v2:" + id + ":" + parts.length);
    await secure.discard(name, old);
  },
  async removeItem(name: string) {
    const old = await SecureStore.getItemAsync(name);
    await SecureStore.deleteItemAsync(name);
    await secure.discard(name, old);
  },
};
export const supabase = configured
  ? createClient(endpoint!, key!, {
      auth: {
        storage: Platform.OS === "web" ? undefined : secure,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null!;
