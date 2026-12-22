import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePostmark } from "@/context/postmark-context";
import { LiquidGlass } from "@/components/liquid-glass";
import { AppIcon } from "@/components/app-icon";
import { PostageStamp } from "@/components/postage-stamp";
import { PolaroidCard } from "@/components/polaroid-card";
import { colors, fonts, radius, spacing } from "@/theme";
import type { CityIssue, TravelCheckIn } from "@/types/postmark";

type SearchFilter = "all" | "places" | "memories";

interface MemoryResult {
  issue: CityIssue;
  checkIn: TravelCheckIn;
  photoUrl: string;
}

const FILTERS: { id: SearchFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "places", label: "Places" },
  { id: "memories", label: "Memories" },
];

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const { issues, flyTo, track } = usePostmark();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");

  const normalized = query.trim().toLowerCase();

  const matchingPlaces = useMemo(() => {
    if (!normalized) return issues;
    return issues.filter((issue) => {
      const cityMatch =
        issue.cityName.toLowerCase().includes(normalized) ||
        issue.countryName.toLowerCase().includes(normalized) ||
        issue.title.toLowerCase().includes(normalized) ||
        issue.dateRangeLabel.toLowerCase().includes(normalized);
      if (cityMatch) return true;
      return issue.checkIns.some(
        (c) =>
          (c.spotName && c.spotName.toLowerCase().includes(normalized)) ||
          c.headline.toLowerCase().includes(normalized),
      );
    });
  }, [issues, normalized]);

  const matchingMemories = useMemo<MemoryResult[]>(() => {
    const results: MemoryResult[] = [];
    for (const issue of issues) {
      for (const checkIn of issue.checkIns) {
        const matches =
          !normalized ||
          checkIn.headline.toLowerCase().includes(normalized) ||
          (checkIn.spotName &&
            checkIn.spotName.toLowerCase().includes(normalized)) ||
          checkIn.story.toLowerCase().includes(normalized) ||
          issue.cityName.toLowerCase().includes(normalized) ||
          issue.countryName.toLowerCase().includes(normalized);

        if (matches) {
          const pairedPhoto = issue.photos.find(
            (p) => p.checkInId === checkIn.id,
          );
          results.push({
            issue,
            checkIn,
            photoUrl: pairedPhoto?.url || issue.featuredPhotoUrl,
          });
        }
      }
    }
    return results;
  }, [issues, normalized]);

  const showPlaces =
    (filter === "all" || filter === "places") && matchingPlaces.length > 0;
  const showMemories =
    (filter === "all" || filter === "memories") && matchingMemories.length > 0;
  const isEmpty = !showPlaces && !showMemories;

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  }, [router]);

  const handleFlyTo = useCallback(
    (issue: CityIssue) => {
      Keyboard.dismiss();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      flyTo(issue.lat, issue.lon, 3.8);
      track("search_fly_to", { issueId: issue.id, cityName: issue.cityName });
      router.back();
    },
    [flyTo, router, track],
  );

  const handleOpenMemory = useCallback(
    (issueId: string, checkInId: string) => {
      Keyboard.dismiss();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      track("search_memory_open", { issueId, checkInId });
      router.replace({
        pathname: "/issue/[cityId]",
        params: { cityId: issueId },
      });
    },
    [router, track],
  );

  const handleSelectFilter = useCallback((next: SearchFilter) => {
    Haptics.selectionAsync().catch(() => {});
    setFilter(next);
  }, []);

  const handleClearQuery = useCallback(() => {
    setQuery("");
    inputRef.current?.focus();
  }, []);

  return (
    <View style={styles.backdrop}>
      <StatusBar style="light" />

      {/* Tap dimmed backdrop outside overlay to dismiss */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close search"
        onPress={handleClose}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
        style={[
          styles.sheetPositioner,
          {
            paddingTop: Math.max(14, insets.top + 8),
            paddingBottom: Math.max(18, insets.bottom + 10),
          },
        ]}
        pointerEvents="box-none"
      >
        <LiquidGlass tint="dark" borderRadius={32} style={styles.glassOverlay}>
          <View style={styles.innerContent}>
            {/* Search Input Header */}
            <View style={styles.searchHeaderRow}>
              <View style={styles.inputBar}>
                <AppIcon
                  name="search"
                  size={17}
                  color="rgba(255, 255, 255, 0.72)"
                  weight="medium"
                />
                <TextInput
                  ref={inputRef}
                  value={query}
                  onChangeText={setQuery}
                  autoFocus
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  placeholder="Search places & memories…"
                  placeholderTextColor="rgba(255, 255, 255, 0.46)"
                  selectionColor={colors.white}
                  style={styles.input}
                />
                {query.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search text"
                    onPress={handleClearQuery}
                    hitSlop={8}
                    style={styles.clearBtn}
                  >
                    <AppIcon
                      name="close"
                      size={12}
                      color={colors.ink}
                      weight="bold"
                    />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel search"
                onPress={handleClose}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>

            {/* Filter Pills: All, Places, Memories */}
            <View style={styles.filterRow}>
              {FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleSelectFilter(item.id)}
                    style={({ pressed }) => [
                      styles.filterPill,
                      active ? styles.filterPillActive : styles.filterPillIdle,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterLabel,
                        active
                          ? styles.filterLabelActive
                          : styles.filterLabelIdle,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Live Filtered Results */}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.resultsContent}
              style={styles.resultsScroll}
            >
              {showPlaces ? (
                <View style={styles.section}>
                  <Text style={styles.sectionKicker}>FLY TO</Text>
                  <View style={styles.sectionList}>
                    {matchingPlaces.map((issue) => {
                      const memoryCount = issue.checkIns.length;
                      const matchedSpot = normalized
                        ? issue.checkIns.find((c) =>
                            c.spotName?.toLowerCase().includes(normalized),
                          )?.spotName
                        : undefined;

                      return (
                        <Pressable
                          key={issue.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Fly to ${issue.cityName}, ${issue.countryName}`}
                          onPress={() => handleFlyTo(issue)}
                          style={({ pressed }) => [
                            styles.placeRow,
                            pressed && styles.rowPressed,
                          ]}
                        >
                          <PostageStamp
                            uri={issue.featuredPhotoUrl}
                            width={48}
                            height={58}
                          />

                          <View style={styles.placeMeta}>
                            <Text numberOfLines={1} style={styles.placeTitle}>
                              {issue.cityName}, {issue.countryName}
                            </Text>
                            <Text numberOfLines={1} style={styles.placeSub}>
                              {matchedSpot
                                ? `${matchedSpot} · ${issue.dateRangeLabel}`
                                : `${memoryCount} ${
                                    memoryCount === 1 ? "memory" : "memories"
                                  } · ${issue.dateRangeLabel}`}
                            </Text>
                          </View>

                          <View style={styles.flyPill}>
                            <Text style={styles.flyPillText}>Fly to ↗</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {showMemories ? (
                <View style={styles.section}>
                  <Text style={styles.sectionKicker}>MEMORIES</Text>
                  <View style={styles.sectionList}>
                    {matchingMemories.map(
                      ({ issue, checkIn, photoUrl }, idx) => (
                        <Pressable
                          key={checkIn.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Read ${checkIn.headline} in ${issue.cityName}`}
                          onPress={() => handleOpenMemory(issue.id, checkIn.id)}
                          style={({ pressed }) => [
                            styles.memoryRow,
                            pressed && styles.rowPressed,
                          ]}
                        >
                          <PolaroidCard
                            uri={photoUrl}
                            width={54}
                            height={66}
                            rotation={idx % 2 === 0 ? -2.2 : 2.2}
                          />

                          <View style={styles.memoryMeta}>
                            <Text
                              numberOfLines={1}
                              style={styles.memoryHeadline}
                            >
                              {checkIn.headline}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={styles.memorySubline}
                            >
                              {issue.cityName}
                              {checkIn.spotName ? ` · ${checkIn.spotName}` : ""}
                              {checkIn.visitedAtLabel
                                ? ` · ${checkIn.visitedAtLabel.split("·")[0].trim()}`
                                : ""}
                            </Text>
                            <Text
                              numberOfLines={2}
                              style={styles.memorySnippet}
                            >
                              {checkIn.story}
                            </Text>
                          </View>

                          <AppIcon
                            name="forward"
                            size={15}
                            color="rgba(255, 255, 255, 0.45)"
                            weight="semibold"
                          />
                        </Pressable>
                      ),
                    )}
                  </View>
                </View>
              ) : null}

              {isEmpty ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <AppIcon
                      name="globe"
                      size={22}
                      color="rgba(255, 255, 255, 0.72)"
                    />
                  </View>
                  <Text style={styles.emptyTitle}>
                    No matching places or memories
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    Try searching a city, neighborhood, or journal moment.
                  </Text>
                  {query.length > 0 ? (
                    <Pressable
                      onPress={handleClearQuery}
                      style={({ pressed }) => [
                        styles.clearSearchPill,
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <Text style={styles.clearSearchPillText}>
                        Clear search
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </ScrollView>
          </View>
        </LiquidGlass>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 8, 17, 0.72)",
  },
  sheetPositioner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flex: 1,
    paddingHorizontal: 14,
  },
  glassOverlay: {
    flex: 1,
    width: "100%",
  },
  innerContent: {
    flex: 1,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  searchHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  inputBar: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.11)",
    borderWidth: 0.75,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    color: colors.white,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.88)",
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    marginBottom: 8,
  },
  filterPill: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0.75,
  },
  filterPillActive: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },
  filterPillIdle: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  filterLabelActive: {
    color: colors.ink,
  },
  filterLabelIdle: {
    color: "rgba(255, 255, 255, 0.82)",
  },
  resultsScroll: {
    flex: 1,
  },
  resultsContent: {
    paddingTop: 10,
    paddingBottom: spacing.xl,
    gap: 22,
  },
  section: {
    gap: 10,
  },
  sectionKicker: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: "rgba(255, 255, 255, 0.52)",
    paddingHorizontal: 4,
  },
  sectionList: {
    gap: 10,
  },
  placeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    borderWidth: 0.75,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  placeMeta: {
    flex: 1,
    gap: 3,
  },
  placeTitle: {
    fontFamily: fonts.serif,
    fontSize: 16.5,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: -0.2,
  },
  placeSub: {
    fontSize: 12.5,
    color: "rgba(255, 255, 255, 0.62)",
  },
  flyPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  flyPillText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.1,
  },
  memoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: 0.75,
    borderColor: "rgba(255, 255, 255, 0.11)",
  },
  memoryMeta: {
    flex: 1,
    gap: 3,
  },
  memoryHeadline: {
    fontFamily: fonts.serif,
    fontSize: 16,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: -0.2,
  },
  memorySubline: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.5,
    color: "rgba(255, 255, 255, 0.55)",
    textTransform: "uppercase",
  },
  memorySnippet: {
    fontSize: 13,
    lineHeight: 18,
    color: "rgba(255, 255, 255, 0.74)",
    marginTop: 2,
  },
  rowPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 46,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 0.75,
    borderColor: "rgba(255, 255, 255, 0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fonts.serif,
    fontSize: 18,
    fontWeight: "700",
    color: colors.white,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: "rgba(255, 255, 255, 0.6)",
    textAlign: "center",
    lineHeight: 19,
  },
  clearSearchPill: {
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  clearSearchPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
  },
});
