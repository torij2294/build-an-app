import { VoiceNote } from "@/components/voice-note";
import { Action, feedback } from "@/components/form";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import React, { useMemo, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { usePostmark } from "@/context/postmark-context";
import { AppIcon } from "@/components/app-icon";
import { LiquidGlass } from "@/components/liquid-glass";
import { PolaroidCard } from "@/components/polaroid-card";
import { PostmarkSeal } from "@/components/postmark-seal";
import { colors, fonts, radius, spacing, typography } from "@/theme";
import { TravelCheckIn, TravelPhoto } from "@/types/postmark";

function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

function getSpotLabel(checkIn: TravelCheckIn): string {
  if (checkIn.spotName && checkIn.spotName.trim().length > 0) {
    return checkIn.spotName.trim();
  }
  const words = checkIn.headline.trim().split(/\s+/);
  return words.slice(0, 3).join(" ");
}

export function IssueReaderScreen() {
  const { cityId } = useLocalSearchParams<{ cityId?: string | string[] }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { remove, getIssueById, startDraftFromIssue, track } = usePostmark();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const resolvedId = Array.isArray(cityId) ? cityId[0] : cityId;
  const issue = useMemo(
    () => (resolvedId ? getIssueById(resolvedId) : undefined),
    [resolvedId, getIssueById],
  );

  const [selectedSpotKey, setSelectedSpotKey] = useState<string>("all");

  const sortedCheckIns = useMemo(() => {
    if (!issue) return [];
    return [...issue.checkIns].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [issue]);

  // Deduplicate spot filter pills so multiple memories at the same spot never create duplicate pills
  const uniqueSpotFilters = useMemo(() => {
    const seen = new Map<string, string>();
    for (const checkIn of sortedCheckIns) {
      const label = getSpotLabel(checkIn);
      const key = label.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, label);
      }
    }
    return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
  }, [sortedCheckIns]);

  const visibleCheckIns = useMemo(() => {
    if (selectedSpotKey === "all") return sortedCheckIns;
    return sortedCheckIns.filter(
      (c) => getSpotLabel(c).trim().toLowerCase() === selectedSpotKey,
    );
  }, [selectedSpotKey, sortedCheckIns]);

  const photosByCheckIn = useMemo(() => {
    const map = new Map<string, TravelPhoto[]>();
    if (!issue) return map;
    for (const photo of issue.photos) {
      if (photo.checkInId) {
        const list = map.get(photo.checkInId) || [];
        list.push(photo);
        map.set(photo.checkInId, list);
      }
    }
    return map;
  }, [issue]);

  if (!issue) {
    return (
      <View style={[styles.container, styles.emptyWrap]}>
        <StatusBar style="dark" />
        <Text style={typography.title}>Issue not found</Text>
        <Action
          label="Back to journal"
          onPress={() => router.replace("/issues")}
        />
      </View>
    );
  }

  const issueNo = String(issue.issueNumber).padStart(2, "0");
  const coordsLabel = formatCoordinates(issue.lat, issue.lon);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  };

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const targetChapter = visibleCheckIns[0]?.id || sortedCheckIns[0]?.id;
    startDraftFromIssue(issue.id, targetChapter);
    track("issue_edit_opened", { issueId: issue.id });
    router.push("/edit-issue");
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const chaptersText = sortedCheckIns
      .map((c) => `${c.headline}\n${c.visitedAtLabel}\n${c.story}`)
      .join("\n\n");

    const dispatch = [
      `POSTMARK · ISSUE NO. ${issueNo}`,
      `${issue.title} (${coordsLabel})`,
      issue.dateRangeLabel,
      "────────────────────────",
      "",
      chaptersText,
    ].join("\n");

    try {
      await Share.share({
        title: `Postmark — ${issue.title}`,
        message: dispatch,
      });
      track("issue_shared", { issueId: issue.id });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSelectSpot = (spotKey: string) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedSpotKey(spotKey);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const openPhoto = (photoId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    track("lightbox_opened", { issueId: issue.id, photoId });
    router.push({
      pathname: "/photo/[photoId]",
      params: { photoId, issueId: issue.id },
    });
  };

  const getPhotosForChapter = (
    checkIn: TravelCheckIn,
    idx: number,
  ): TravelPhoto[] => {
    const linked = photosByCheckIn.get(checkIn.id);
    if (linked && linked.length > 0) return linked;
    const fallback = issue.photos[idx];
    return fallback ? [fallback] : [];
  };

  const topBarHeight = insets.top + 56;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Pinned Transparent Header Bar with Liquid Glass Controls */}
      <View
        pointerEvents="box-none"
        style={[styles.topBar, { paddingTop: insets.top + 6 }]}
      >
        <LiquidGlass
          tint="light"
          isInteractive
          borderRadius={radius.pill}
          style={styles.circleGlass}
        >
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [
              styles.circleBtn,
              pressed && styles.pressedBtn,
            ]}
          >
            <AppIcon
              name="back"
              size={19}
              weight="semibold"
              color={colors.ink}
            />
          </Pressable>
        </LiquidGlass>

        <View
          pointerEvents="none"
          style={[styles.topBrandWrap, { top: insets.top + 6 }]}
        >
          <Text style={styles.topBrand}>POSTMARK</Text>
        </View>

        <View style={styles.topRightActions}>
          <LiquidGlass
            tint="light"
            isInteractive
            borderRadius={radius.pill}
            style={styles.circleGlass}
          >
            <Pressable
              onPress={handleEdit}
              accessibilityRole="button"
              accessibilityLabel="Edit Issue"
              style={({ pressed }) => [
                styles.circleBtn,
                pressed && styles.pressedBtn,
              ]}
            >
              <AppIcon
                name="edit"
                size={17}
                weight="medium"
                color={colors.ink}
              />
            </Pressable>
          </LiquidGlass>

          <LiquidGlass
            tint="light"
            isInteractive
            borderRadius={radius.pill}
            style={styles.circleGlass}
          >
            <Pressable
              onPress={handleShare}
              accessibilityRole="button"
              accessibilityLabel="Share Issue"
              style={({ pressed }) => [
                styles.circleBtn,
                pressed && styles.pressedBtn,
              ]}
            >
              <AppIcon
                name="share"
                size={17}
                weight="medium"
                color={colors.ink}
              />
            </Pressable>
          </LiquidGlass>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topBarHeight + 10,
            paddingBottom: insets.bottom + 56,
          },
        ]}
      >
        {/* News-Article Editorial Masthead */}
        <View style={styles.masthead}>
          <View style={styles.mastheadTopRule} />
          <View style={styles.mastheadSubRule} />

          <View style={styles.mastheadBody}>
            <View style={styles.mastheadTextCol}>
              <Text style={styles.mastheadKicker}>
                ISSUE NO. {issueNo} · {coordsLabel}
              </Text>
              <Text style={styles.mastheadTitle}>{issue.title}</Text>
              <Text style={styles.mastheadDate}>{issue.dateRangeLabel}</Text>
            </View>

            <View style={styles.sealWrap}>
              <PostmarkSeal
                city={issue.cityName}
                dateLabel={issue.postmarkDateLabel}
                size={76}
              />
            </View>
          </View>
        </View>

        {/* Horizontal Spot-Jump Pills (deduplicated by spot name) */}
        {uniqueSpotFilters.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.spotRow}
            style={styles.spotScroll}
          >
            <Pressable
              onPress={() => handleSelectSpot("all")}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedSpotKey === "all" }}
              style={({ pressed }) => [
                styles.spotPill,
                selectedSpotKey === "all" && styles.spotPillActive,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text
                style={[
                  styles.spotPillText,
                  selectedSpotKey === "all" && styles.spotPillTextActive,
                ]}
              >
                All
              </Text>
            </Pressable>

            {uniqueSpotFilters.map((spot) => {
              const active = selectedSpotKey === spot.key;
              return (
                <Pressable
                  key={spot.key}
                  onPress={() => handleSelectSpot(spot.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.spotPill,
                    active && styles.spotPillActive,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text
                    style={[
                      styles.spotPillText,
                      active && styles.spotPillTextActive,
                    ]}
                  >
                    {spot.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Clean News-Article Chapters — NO colored dot location tags, NO horizontal divider lines */}
        <View style={styles.articlesWrap}>
          {visibleCheckIns.map((checkIn, idx) => {
            const chapterPhotos = getPhotosForChapter(checkIn, idx);
            const photoOnLeft = idx % 2 === 0;
            const paragraphs = checkIn.story
              .split(/\n\n+/)
              .map((p) => p.trim())
              .filter(Boolean);
            const leadParagraph = paragraphs[0] || checkIn.story;
            const extraParagraphs = paragraphs.slice(1);

            const polaroidCluster =
              chapterPhotos.length === 0 ? null : chapterPhotos.length === 1 ? (
                <View style={styles.singlePolaroidCol}>
                  <PolaroidCard
                    uri={chapterPhotos[0].url}
                    width={136}
                    height={168}
                    rotation={photoOnLeft ? -2.6 : 2.6}
                    caption={chapterPhotos[0].caption || chapterPhotos[0].title}
                    onPress={() => openPhoto(chapterPhotos[0].id)}
                  />
                </View>
              ) : (
                <View style={styles.fanPolaroidCol}>
                  <View style={styles.fanBackCard}>
                    <PolaroidCard
                      uri={chapterPhotos[1].url}
                      width={112}
                      height={140}
                      rotation={photoOnLeft ? 6.5 : -6.5}
                      caption={chapterPhotos[1].caption}
                      onPress={() => openPhoto(chapterPhotos[1].id)}
                    />
                  </View>
                  <View style={styles.fanFrontCard}>
                    <PolaroidCard
                      uri={chapterPhotos[0].url}
                      width={124}
                      height={154}
                      rotation={photoOnLeft ? -4 : 4}
                      caption={
                        chapterPhotos[0].caption || chapterPhotos[0].title
                      }
                      onPress={() => openPhoto(chapterPhotos[0].id)}
                    />
                  </View>
                </View>
              );

            return (
              <View key={checkIn.id} style={styles.articleSection}>
                {/* Clean Article Header: Serif Headline + Quiet Mono Date & Time */}
                <View style={styles.articleHeader}>
                  <Text style={styles.articleHeadline}>{checkIn.headline}</Text>
                  <Text style={styles.articleTimestamp}>
                    {checkIn.visitedAtLabel}
                  </Text>
                </View>

                {/* Alternating Editorial Spread */}
                <View
                  style={[
                    styles.spreadRow,
                    !photoOnLeft && styles.spreadRowReverse,
                  ]}
                >
                  {polaroidCluster}
                  <View style={styles.storyCol}>
                    <Text style={styles.storyBody}>{leadParagraph}</Text>
                  </View>
                </View>

                {extraParagraphs.map((para, pIdx) => (
                  <Text key={pIdx} style={styles.extraParagraph}>
                    {para}
                  </Text>
                ))}
              </View>
            );
          })}
        </View>

        {issue.audio && <VoiceNote uri={issue.audio} />}
        {/* Quiet Editorial Colophon */}
        <View style={styles.colophon}>
          <Text style={styles.colophonText}>
            END OF DISPATCH · ISSUE NO. {issueNo}
          </Text>
          <Pressable
            onPress={handleEdit}
            style={({ pressed }) => [
              styles.colophonAction,
              pressed && { opacity: 0.72 },
            ]}
          >
            <AppIcon name="edit" size={13} color={colors.inkSecondary} />
            <Text style={styles.colophonActionText}>Edit dispatch</Text>
          </Pressable>
          <Action
            label="Delete dispatch"
            id="delete-dispatch"
            danger
            quiet
            onPress={() =>
              Alert.alert(
                "Delete this dispatch?",
                "The story, photos and voice note will be removed.",
                [
                  { text: "Cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                      try {
                        await remove(issue.id);
                        feedback("success");
                        router.back();
                      } catch {
                        Alert.alert("Could not delete", "Please retry.");
                      }
                    },
                  },
                ],
              )
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    flex: 1,
    backgroundColor: colors.white,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topBrandWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  topBrand: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 2.4,
    color: colors.ink,
  },
  topRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  circleGlass: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pressedBtn: {
    opacity: 0.65,
  },
  scrollContent: {
    paddingHorizontal: 22,
  },
  masthead: {
    marginBottom: 20,
  },
  mastheadTopRule: {
    height: 1.5,
    backgroundColor: colors.ink,
    width: "100%",
  },
  mastheadSubRule: {
    height: 0.6,
    backgroundColor: colors.hairlineStrong,
    width: "100%",
    marginTop: 2.5,
    marginBottom: 18,
  },
  mastheadBody: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  mastheadTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  mastheadKicker: {
    ...typography.monoKicker,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.inkSecondary,
    marginBottom: 6,
  },
  mastheadTitle: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: colors.ink,
  },
  mastheadDate: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    marginTop: 6,
    fontWeight: "400",
  },
  sealWrap: {
    marginTop: -4,
    marginRight: -4,
    transform: [{ rotate: "11deg" }],
  },
  spotScroll: {
    marginHorizontal: -22,
    marginBottom: 28,
  },
  spotRow: {
    paddingHorizontal: 22,
    gap: 8,
    alignItems: "center",
  },
  spotPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  spotPillActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  spotPillText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.inkSecondary,
  },
  spotPillTextActive: {
    color: colors.white,
  },
  articlesWrap: {
    gap: 38,
  },
  articleSection: {
    gap: 14,
  },
  articleHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 10,
  },
  articleHeadline: {
    flex: 1,
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  articleTimestamp: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    fontWeight: "600",
    letterSpacing: 0.7,
    color: colors.inkMuted,
    textTransform: "uppercase",
    flexShrink: 0,
  },
  spreadRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  spreadRowReverse: {
    flexDirection: "row-reverse",
  },
  singlePolaroidCol: {
    paddingTop: 4,
    paddingBottom: 6,
  },
  fanPolaroidCol: {
    width: 142,
    height: 174,
    position: "relative",
    paddingTop: 4,
  },
  fanBackCard: {
    position: "absolute",
    top: 12,
    right: 0,
    zIndex: 1,
  },
  fanFrontCard: {
    position: "absolute",
    top: 2,
    left: 0,
    zIndex: 2,
  },
  storyCol: {
    flex: 1,
    paddingTop: 2,
  },
  storyBody: {
    ...typography.body,
    fontSize: 14.5,
    lineHeight: 22.5,
    color: "#222226",
  },
  extraParagraph: {
    ...typography.body,
    fontSize: 14.5,
    lineHeight: 22.5,
    color: "#222226",
    marginTop: 4,
  },
  colophon: {
    marginTop: 44,
    alignItems: "center",
    gap: 10,
    paddingVertical: spacing.md,
  },
  colophonText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.4,
    color: colors.inkMuted,
  },
  colophonAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  colophonActionText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.inkSecondary,
  },
});
