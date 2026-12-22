import React, { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { usePostmark } from "@/context/postmark-context";
import { AppIcon } from "@/components/app-icon";
import { FloatingDock } from "@/components/floating-dock";
import { PolaroidCard } from "@/components/polaroid-card";
import { PostageStamp } from "@/components/postage-stamp";
import { colors, fonts, radius, shadows, typography } from "@/theme";
import { CityIssue, TravelPhoto } from "@/types/postmark";

type ViewMode = "issues" | "timeline";

const SEGMENT_WIDTH = 82;
const ARCHIVE_WIDTH = 960;
const CARD_GAP = 14;
const LIST_INSET = 20;

function formatIssueKicker(issue: CityIssue): string {
  const num = String(issue.issueNumber).padStart(2, "0");
  const d = new Date(issue.updatedAt);
  if (!Number.isNaN(d.getTime())) {
    const month = d
      .toLocaleDateString("en-US", { month: "short" })
      .toUpperCase();
    const year = d.getFullYear();
    return `NO. ${num} · ${month} ${year}`;
  }
  return `NO. ${num} · ${issue.postmarkDateLabel}`;
}

function formatTimelineDateHeader(issue: CityIssue): string {
  const latestCheckIn = issue.checkIns[0];
  const iso = latestCheckIn?.visitedAtIso || issue.updatedAt;
  const d = new Date(iso);
  if (!Number.isNaN(d.getTime())) {
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays === 0) return `Today · ${issue.cityName}`;
    if (diffDays === 1) {
      return `Yesterday · ${issue.cityName}`;
    }
    const day = d.getDate();
    const monthLong = d.toLocaleDateString("en-US", { month: "long" });
    return `${day} ${monthLong} · ${issue.cityName}`;
  }
  return `${issue.dateRangeLabel} · ${issue.cityName}`;
}

interface TimelineGroup {
  id: string;
  issueId: string;
  dateLabel: string;
  cityName: string;
  subtitle: string;
  photos: TravelPhoto[];
}

export function IssuesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const listWidth = Math.min(width, ARCHIVE_WIDTH);
  const cardWidth =
    listWidth >= 736
      ? Math.floor((listWidth - LIST_INSET * 2 - CARD_GAP) / 2)
      : undefined;
  const { issues, track, refresh } = usePostmark();
  const [refreshing, setRefreshing] = useState(false);
  const control = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        try {
          await refresh();
        } finally {
          setRefreshing(false);
        }
      }}
    />
  );
  const [mode, setMode] = useState<ViewMode>("issues");

  const indicatorX = useSharedValue(0);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const switchMode = (next: ViewMode) => {
    if (next === mode) return;
    Haptics.selectionAsync().catch(() => {});
    setMode(next);
    indicatorX.set(
      withTiming(next === "issues" ? 0 : SEGMENT_WIDTH, { duration: 150 }),
    );
    track("issues_mode_switched", { mode: next });
  };

  const sortedIssues = useMemo(
    () => [...issues].sort((a, b) => b.issueNumber - a.issueNumber),
    [issues],
  );

  const timelineGroups: TimelineGroup[] = useMemo(() => {
    return sortedIssues.map((issue) => {
      const photos: TravelPhoto[] = issue.photos;
      return {
        id: `tl-${issue.id}`,
        issueId: issue.id,
        dateLabel: formatTimelineDateHeader(issue),
        cityName: issue.cityName,
        subtitle: `${photos.length} ${photos.length === 1 ? "frame" : "frames"}`,
        photos,
      };
    });
  }, [sortedIssues]);

  const openIssue = (issueId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push({ pathname: "/issue/[cityId]", params: { cityId: issueId } });
  };

  const openPhoto = (photoId: string, issueId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push({
      pathname: "/photo/[photoId]",
      params: { photoId, issueId },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header with Serif Title & Monochrome Segmented Toggle */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.title}>Issues</Text>

        <View style={styles.segmentedTrack}>
          <Animated.View style={[styles.segmentedThumb, indicatorStyle]} />

          <Pressable
            onPress={() => switchMode("issues")}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === "issues" }}
            style={styles.segmentBtn}
          >
            <Text
              style={[
                styles.segmentText,
                mode === "issues" && styles.segmentTextActive,
              ]}
            >
              Issues
            </Text>
          </Pressable>

          <Pressable
            onPress={() => switchMode("timeline")}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === "timeline" }}
            style={styles.segmentBtn}
          >
            <Text
              style={[
                styles.segmentText,
                mode === "timeline" && styles.segmentTextActive,
              ]}
            >
              Timeline
            </Text>
          </Pressable>
        </View>
      </View>

      {!issues.length ? (
        <Text style={{ padding: 24, color: colors.inkSecondary }}>
          No issues yet. Tap + to write your first dispatch.
        </Text>
      ) : mode === "issues" ? (
        <ScrollView
          refreshControl={control}
          key="issues-list"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.issuesListContent,
            cardWidth ? styles.issueColumns : null,
            { paddingBottom: insets.bottom + 116 },
          ]}
        >
          {sortedIssues.map((issue) => {
            const excerpt =
              issue.checkIns[0]?.story ||
              `Memories and photographs from ${issue.title}.`;
            const chapterCount = issue.checkIns.length;
            const photoCount = issue.photos.length;

            return (
              <View
                key={issue.id}
                style={cardWidth ? { width: cardWidth } : undefined}
              >
                <Pressable
                  onPress={() => openIssue(issue.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${issue.title} issue`}
                  style={({ pressed }) => [
                    styles.issueCard,
                    pressed && styles.issueCardPressed,
                  ]}
                >
                  <View style={styles.stampHolder}>
                    <PostageStamp
                      uri={issue.featuredPhotoUrl}
                      width={86}
                      height={108}
                    />
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.cardKicker}>
                      {formatIssueKicker(issue)}
                    </Text>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {issue.title}
                    </Text>
                    <Text style={styles.cardExcerpt} numberOfLines={2}>
                      {excerpt}
                    </Text>
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardMeta}>
                        {chapterCount}{" "}
                        {chapterCount === 1 ? "CHAPTER" : "CHAPTERS"} ·{" "}
                        {photoCount} {photoCount === 1 ? "PHOTO" : "PHOTOS"}
                      </Text>
                      <AppIcon
                        name="forward"
                        size={14}
                        color={colors.inkMuted}
                      />
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView
          refreshControl={control}
          key="timeline-list"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.timelineContent,
            { paddingBottom: insets.bottom + 116 },
          ]}
        >
          {timelineGroups.map((group) => (
            <View key={group.id} style={styles.timelineGroup}>
              <Pressable
                onPress={() => openIssue(group.issueId)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.timelineHeaderRow,
                  pressed && styles.timelineHeaderPressed,
                ]}
              >
                <Text style={styles.timelineDateHeader}>{group.dateLabel}</Text>
                <View style={styles.timelineRightMeta}>
                  <Text style={styles.timelineCountText}>{group.subtitle}</Text>
                  <AppIcon name="forward" size={13} color={colors.inkMuted} />
                </View>
              </Pressable>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.polaroidStrip}
              >
                {group.photos.map((photo, pIdx) => {
                  const rotations = [-3.2, 2.6, -2.0, 3.0];
                  const rot = rotations[pIdx % rotations.length];
                  const verticalOffset = pIdx % 2 === 0 ? 0 : 8;
                  return (
                    <View
                      key={photo.id}
                      style={[
                        styles.stripCardWrap,
                        { marginTop: verticalOffset },
                        pIdx > 0 && styles.stripOverlap,
                      ]}
                    >
                      <PolaroidCard
                        uri={photo.url}
                        width={148}
                        height={184}
                        rotation={rot}
                        caption={photo.caption || photo.title}
                        onPress={() => openPhoto(photo.id, group.issueId)}
                      />
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          ))}
        </ScrollView>
      )}

      <FloatingDock activeTab="issues" darkSurface={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    width: "100%",
    maxWidth: ARCHIVE_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    ...typography.masthead,
    fontSize: 32,
  },
  segmentedTrack: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.hairline,
    position: "relative",
  },
  segmentedThumb: {
    position: "absolute",
    top: 3,
    left: 3,
    width: SEGMENT_WIDTH,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  segmentBtn: {
    width: SEGMENT_WIDTH,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.inkSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  issueColumns: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  issuesListContent: {
    width: "100%",
    maxWidth: ARCHIVE_WIDTH,
    alignSelf: "center",
    paddingHorizontal: LIST_INSET,
    paddingTop: 6,
    gap: CARD_GAP,
  },
  issueCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 14,
    gap: 15,
    boxShadow: shadows.card,
  },
  issueCardPressed: {
    backgroundColor: colors.surfaceSoft,
  },
  stampHolder: {
    padding: 7,
    borderRadius: 14,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardKicker: {
    ...typography.monoKicker,
    fontSize: 10,
    letterSpacing: 1.1,
    color: colors.inkMuted,
  },
  cardTitle: {
    fontFamily: fonts.serif,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  cardExcerpt: {
    ...typography.subhead,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  cardMeta: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    fontWeight: "600",
    letterSpacing: 0.9,
    color: colors.inkMuted,
  },
  timelineContent: {
    width: "100%",
    maxWidth: ARCHIVE_WIDTH,
    alignSelf: "center",
    paddingTop: 8,
    gap: 28,
  },
  timelineGroup: {
    gap: 10,
  },
  timelineHeaderRow: {
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  timelineHeaderPressed: {
    opacity: 0.76,
  },
  timelineDateHeader: {
    fontFamily: fonts.serif,
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.2,
    color: colors.ink,
  },
  timelineRightMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timelineCountText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
    color: colors.inkMuted,
    textTransform: "uppercase",
  },
  polaroidStrip: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 14,
    alignItems: "flex-start",
  },
  stripCardWrap: {
    zIndex: 1,
  },
  stripOverlap: {
    marginLeft: -10,
  },
});
