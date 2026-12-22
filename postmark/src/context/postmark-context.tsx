import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert, AppState } from "react-native";
import type { User } from "@supabase/supabase-js";
import { File } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { supabase } from "@/lib/supabase";
import { logObserveEvent } from "@/lib/observe-safe";
import {
  bucket,
  readEntries,
  mediaLinks,
  storeEntry,
  deleteEntry,
  removeFiles,
  paths,
  type Journal,
  type Entry,
} from "@/lib/journal";
import type { CityIssue, UserProfile } from "@/types/postmark";

type Target = { lat: number; lon: number; zoom: number; timestamp: number };
type Media = { id: string; uri: string; local?: boolean };
export type Form = {
  city: string;
  country: string;
  headline: string;
  story: string;
  lat: number;
  lon: number;
  visited_at: string;
  photos: Media[];
  audio: Media | null;
};
type Store = {
  user: UserProfile | null;
  authLoading: boolean;
  problem: string;
  refresh: () => Promise<void>;
  issues: CityIssue[];
  globeTarget: Target | null;
  flyTo: (lat: number, lon: number, zoom?: number) => void;
  getIssueById: (id: string) => CityIssue | undefined;
  startDraftFromIssue: (id: string, chapter?: string) => void;
  editing?: Journal;
  save: (form: Form, old?: Journal) => Promise<void>;
  remove: (id: string) => Promise<void>;
  setFeaturedStamp: (id: string, photo: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<boolean>;
  signOut: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  track: (name: string, properties?: object) => void;
};
const Context = createContext<Store | null>(null);
const track = (name: string) => logObserveEvent(name, {});
export function message(e: unknown) {
  return e && typeof e === "object" && "message" in e
    ? String(e.message)
    : "Check your connection and try again.";
}
function asIssue(
  row: Journal,
  links: Map<string, string>,
  number: number,
): CityIssue {
  const date = new Date(row.visited_at + "T12:00:00");
  const label = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const files = paths(row);
  const photos = row.photos.map((id, i) => ({
    id,
    issueId: row.id,
    checkInId: row.id,
    url: links.get(files[i])!,
    title: row.headline,
    caption: row.city,
    isFeaturedStamp: i === 0,
    takenAt: label,
    sortOrder: i,
  }));
  return {
    id: row.id,
    cityName: row.city,
    countryName: row.country,
    title: row.city + ", " + row.country,
    issueNumber: number,
    lat: row.lat,
    lon: row.lon,
    updatedAt: row.created_at,
    dateRangeLabel: label,
    postmarkDateLabel: date
      .toLocaleDateString("en-US", { month: "short", year: "2-digit" })
      .toUpperCase(),
    photos,
    featuredPhotoUrl: photos[0]?.url || "",
    audio: row.audio ? links.get(files[files.length - 1]) : undefined,
    checkIns: [
      {
        id: row.id,
        issueId: row.id,
        headline: row.headline,
        spotName: row.city,
        story: row.story,
        visitedAtLabel: label,
        visitedAtIso: date.toISOString(),
        sortOrder: 0,
      },
    ],
  };
}
export function PostmarkProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, busy] = useState(true);
  const [problem, report] = useState("");
  const [rows, setRows] = useState<Journal[]>([]);
  const [links, setLinks] = useState(new Map<string, string>());
  const [globeTarget, target] = useState<Target | null>(null);
  const [editing, edit] = useState<Journal>();
  const current = useRef<User | null>(null);
  const generation = useRef(0);
  const refreshed = useRef(0);
  const refresh = useCallback(async () => {
    const who = current.current;
    if (!who) return;
    const revision = ++generation.current;
    try {
      // A second phone may have deleted the account since we cached its session.
      const identity = await supabase.auth.getUser();
      if (revision !== generation.current) return;
      if (identity.error) {
        if (
          [401, 403, 404].includes(identity.error.status ?? 0) ||
          identity.error.code === "user_not_found" ||
          identity.error.code === "session_not_found"
        ) {
          const result = await supabase.auth.signOut({ scope: "local" });
          if (result.error) throw result.error;
          return;
        }
        throw identity.error;
      }
      if (identity.data.user.id !== who.id) return;
      let { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", who.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const created = await supabase
          .from("profiles")
          .upsert({
            id: who.id,
            display_name:
              who.user_metadata.full_name?.trim() ||
              who.email?.split("@")[0] ||
              "Traveler",
            byline: "",
          })
          .select()
          .single();
        if (created.error) throw created.error;
        data = created.data;
      }
      const journals = await readEntries(supabase, who.id);
      const urls = await mediaLinks(supabase, journals);
      if (revision !== generation.current) return;
      setUser({
        id: who.id,
        email: who.email || "",
        displayName: data.display_name,
        byline: data.byline,
        provider: "email",
        centerReactiveStamps: data.center_reactive_stamps,
        labelDensity: data.label_density,
        cloudSynced: true,
      });
      setRows(journals);
      setLinks(urls);
      refreshed.current = Date.now();
      report("");
    } catch (error) {
      if (revision === generation.current) {
        if (refreshed.current)
          Alert.alert("Could not refresh the journal", message(error));
        else report(message(error));
      }
    } finally {
      if (revision === generation.current) busy(false);
    }
  }, []);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event !== "INITIAL_SESSION" &&
        (session?.user.id ?? null) === (current.current?.id ?? null)
      )
        return;
      generation.current++;
      refreshed.current = 0;
      current.current = session?.user ?? null;
      setUser(null);
      setRows([]);
      setLinks(new Map());
      edit(undefined);
      target(null);
      report("");
      busy(!!session);
      if (session) setTimeout(() => void refresh(), 0);
    });
    const update = () => {
      if (current.current && Date.now() - refreshed.current > 2700000)
        void refresh();
    };
    const timer = setInterval(() => {
      if (!current.current || AppState.currentState !== "active") return;
      if (Date.now() - refreshed.current > 2700000) {
        update();
        return;
      }
      const active = current.current;
      void supabase.auth
        .getUser()
        .then(({ error }) => {
          if (
            error &&
            active === current.current &&
            [401, 403, 404].includes(error.status ?? 0)
          )
            void refresh();
        })
        .catch(() => {});
    }, 120000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void supabase.auth.startAutoRefresh();
        if (current.current && Date.now() - refreshed.current > 15000)
          void refresh();
      } else void supabase.auth.stopAutoRefresh();
    });
    const invalidate = () => {
      generation.current++;
    };
    return () => {
      invalidate();
      data.subscription.unsubscribe();
      subscription.remove();
      clearInterval(timer);
    };
  }, [refresh]);
  const issues = useMemo(
    () => rows.map((r, i) => asIssue(r, links, rows.length - i)),
    [rows, links],
  );
  const flyTo = useCallback(
    (lat: number, lon: number, zoom = 3.2) =>
      target({ lat, lon, zoom, timestamp: Date.now() }),
    [],
  );
  const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
  };
  const deleteAccount = async (password: string) => {
    const { error } = await supabase.functions.invoke("delete-account", {
      body: { password },
    });
    if (error)
      throw new Error(
        error.context?.status === 403
          ? "Check your password."
          : "Could not confirm deletion. Please retry.",
      );
    await signOut();
  };
  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (!user) return false;
    try {
      const { error, data } = await supabase
        .from("profiles")
        .update({
          display_name: patch.displayName,
          byline: patch.byline,
          label_density: patch.labelDensity,
          center_reactive_stamps: patch.centerReactiveStamps,
        })
        .eq("id", user.id)
        .select()
        .single();
      if (error) throw error;
      setUser((u) =>
        u?.id === user.id
          ? {
              ...u,
              displayName: data.display_name,
              byline: data.byline,
              labelDensity: data.label_density,
              centerReactiveStamps: data.center_reactive_stamps,
            }
          : u,
      );
      return true;
    } catch (e) {
      Alert.alert("Not saved", message(e));
      return false;
    }
  };
  const clean = async (names: string[]) => {
    try {
      await removeFiles(supabase, names);
    } catch {
      Alert.alert(
        "Attachment cleanup incomplete",
        "The entry changed but private files could not be removed. Account deletion also clears any remaining files.",
      );
    }
  };
  const save = async (form: Form, old?: Journal) => {
    if (!user || (old && old.user_id !== user.id))
      throw Error("Sign in again.");
    const row: Entry = {
      ...form,
      user_id: user.id,
      id: old?.id ?? randomUUID(),
      photos: form.photos.map((p) => p.id),
      audio: form.audio?.id ?? null,
      revision: old?.revision ?? 1,
    };
    const files = paths(row),
      added: string[] = [];
    const media = [...form.photos, ...(form.audio ? [form.audio] : [])];
    try {
      for (const [i, m] of media.entries()) {
        if (!m.local) continue;
        const file = new File(m.uri);
        if (!file.size || file.size > 12582912)
          throw Error("Each file must be under 12 MB.");
        const { error } = await supabase.storage
          .from(bucket)
          .upload(files[i], await file.arrayBuffer(), {
            contentType: files[i].endsWith("jpg") ? "image/jpeg" : "audio/mp4",
          });
        if (error) throw error;
        added.push(files[i]);
      }
    } catch (error) {
      await clean(added);
      throw error;
    }
    // Keep uploaded bytes on ambiguous connection errors. A confirmed write may already reference them.
    try {
      await storeEntry(supabase, row, old);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code)
        await clean(added);
      throw error;
    }
    if (old) await clean(paths(old).filter((p) => !files.includes(p)));
    track(old ? "journal_updated" : "journal_created");
    await refresh();
    edit(undefined);
    flyTo(row.lat, row.lon, 3.2);
  };
  const remove = async (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row) throw Error("Entry unavailable.");
    await deleteEntry(supabase, row);
    await clean(paths(row));
    edit(undefined);
    await refresh();
    track("journal_deleted");
  };
  const setFeaturedStamp = async (id: string, photo: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row || !row.photos.includes(photo)) throw Error("Photo unavailable.");
    await storeEntry(
      supabase,
      { ...row, photos: [photo, ...row.photos.filter((p) => p !== photo)] },
      row,
    );
    await refresh();
  };
  return (
    <Context.Provider
      value={{
        user,
        issues,
        authLoading,
        problem,
        refresh,
        editing,
        save,
        remove,
        flyTo,
        globeTarget,
        track,
        startDraftFromIssue: (id) => edit(rows.find((r) => r.id === id)),
        getIssueById: (id) => issues.find((i) => i.id === id),
        updateProfile,
        signOut,
        deleteAccount,
        setFeaturedStamp,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function usePostmark() {
  const value = useContext(Context);
  if (!value) throw Error("Missing journal context");
  return value;
}
