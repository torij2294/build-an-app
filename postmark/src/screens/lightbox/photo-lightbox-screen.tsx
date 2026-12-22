import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { randomUUID } from "expo-crypto";
import {
  Alert,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { usePostmark } from "@/context/postmark-context";
import { AppIcon } from "@/components/app-icon";
import { LiquidGlass } from "@/components/liquid-glass";
import { colors, fonts, radius } from "@/theme";
import { TravelPhoto } from "@/types/postmark";

const GALLERY_BG = "#08090C";
const CARD_SPACING = 14;

export function PhotoLightboxScreen() {
  const { photoId, issueId } = useLocalSearchParams<{
    photoId?: string | string[];
    issueId?: string | string[];
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { issues, getIssueById, setFeaturedStamp, startDraftFromIssue, track } =
    usePostmark();

  const resolvedPhotoId = Array.isArray(photoId) ? photoId[0] : photoId;
  const resolvedIssueId = Array.isArray(issueId) ? issueId[0] : issueId;

  const issue = useMemo(() => {
    if (resolvedIssueId) {
      const found = getIssueById(resolvedIssueId);
      if (found) return found;
    }
    if (resolvedPhotoId) {
      const byPhoto = issues.find((iss) =>
        iss.photos.some((p) => p.id === resolvedPhotoId),
      );
      if (byPhoto) return byPhoto;
    }
    return undefined;
  }, [resolvedIssueId, resolvedPhotoId, getIssueById, issues]);

  const photos: TravelPhoto[] = useMemo(() => {
    if (!issue) return [];
    if (issue.photos.length > 0) {
      return [...issue.photos].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [];
  }, [issue]);

  const initialIndex = useMemo(() => {
    if (!resolvedPhotoId) return 0;
    const idx = photos.findIndex((p) => p.id === resolvedPhotoId);
    return idx >= 0 ? idx : 0;
  }, [photos, resolvedPhotoId]);

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [expanded, setExpanded] = useState(false);
  const [justSetStampId, setJustSetStampId] = useState<string | null>(null);
  const listRef = useRef<FlatList<TravelPhoto>>(null);
  const activeIndexRef = useRef(initialIndex);

  // Responsive sheet heights
  const compactHeight = Math.max(
    248,
    Math.min(310, Math.round(windowHeight * 0.35)),
  );
  const expandedHeight = Math.min(
    windowHeight - insets.top - 96,
    Math.round(windowHeight * 0.68),
  );
  const sharing = React.useRef(false);
  const sheetHeight = useSharedValue(compactHeight);
  const sheetDragStart = useSharedValue(compactHeight);

  useEffect(() => {
    sheetHeight.set(
      withTiming(expanded ? expandedHeight : compactHeight, { duration: 190 }),
    );
  }, [expanded, compactHeight, expandedHeight, sheetHeight]);

  const finishSheetDrag = useCallback((next: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    setExpanded(next);
  }, []);

  // Keep continuous drag events on the UI thread. Only a change of state
  // needs to reach React, which also drives the tap and resize transitions.
  const sheetPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          "worklet";
          sheetDragStart.set(sheetHeight.get());
        })
        .onUpdate((e) => {
          "worklet";
          const next = Math.max(
            compactHeight - 24,
            Math.min(
              expandedHeight + 24,
              sheetDragStart.get() - e.translationY,
            ),
          );
          sheetHeight.set(next);
        })
        .onEnd((e, success) => {
          "worklet";
          const move = e.translationY;
          const shouldChange = expanded
            ? move > 28 || e.velocityY > 420
            : move < -28 || e.velocityY < -420;
          if (success && shouldChange) {
            scheduleOnRN(finishSheetDrag, !expanded);
          } else {
            sheetHeight.set(
              withTiming(expanded ? expandedHeight : compactHeight, {
                duration: 150,
              }),
            );
          }
        }),
    [
      compactHeight,
      expanded,
      expandedHeight,
      finishSheetDrag,
      sheetDragStart,
      sheetHeight,
    ],
  );

  const animatedSheetStyle = useAnimatedStyle(() => ({
    height: sheetHeight.get(),
  }));

  // Polaroid sizing so adjacent cards peek cleanly on both edges
  const topBarOffset = insets.top + 58;
  const availableStageHeight = Math.max(
    240,
    windowHeight - topBarOffset - compactHeight - 36,
  );
  const maxCardWidth = Math.min(
    windowWidth - 78,
    windowWidth >= 600 ? 480 : 320,
  );
  const cardHeight = Math.min(
    availableStageHeight - 16,
    Math.round(maxCardWidth * 1.24),
  );
  const cardWidth = Math.min(maxCardWidth, Math.round(cardHeight / 1.22));
  const snapInterval = cardWidth + CARD_SPACING;
  const sideInset = Math.max(16, (windowWidth - cardWidth) / 2);

  // Keep the current photo centered when the iPad rotates or the window resizes.
  const previousInterval = useRef(snapInterval);
  useEffect(() => {
    if (previousInterval.current === snapInterval) return;
    previousInterval.current = snapInterval;
    listRef.current?.scrollToOffset({
      offset: activeIndexRef.current * snapInterval,
      animated: false,
    });
  }, [snapInterval]);

  const activePhoto = photos[activeIndex] || photos[0];

  const activeCheckIn = useMemo(() => {
    if (!issue || !activePhoto) return undefined;
    if (activePhoto.checkInId) {
      const linked = issue.checkIns.find((c) => c.id === activePhoto.checkInId);
      if (linked) return linked;
    }
    return issue.checkIns[activeIndex] || issue.checkIns[0];
  }, [issue, activePhoto, activeIndex]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.max(
        0,
        Math.min(photos.length - 1, Math.round(x / snapInterval)),
      );
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
        Haptics.selectionAsync().catch(() => {});
      }
    },
    [photos.length, snapInterval],
  );

  const scrollToIndex = (index: number) => {
    Haptics.selectionAsync().catch(() => {});
    activeIndexRef.current = index;
    setActiveIndex(index);
    listRef.current?.scrollToOffset({
      offset: index * snapInterval,
      animated: true,
    });
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  };

  const handleShare = async () => {
    if (!issue || !activePhoto || sharing.current) return;
    sharing.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const destination = new File(Paths.cache, randomUUID() + ".jpg");
    try {
      if (!(await Sharing.isAvailableAsync())) throw Error();
      await File.downloadFileAsync(activePhoto.url, destination);
      await Sharing.shareAsync(destination.uri, {
        mimeType: "image/jpeg",
        UTI: "public.jpeg",
      });
      track("photo_share_opened");
    } catch {
      Alert.alert(
        "Could not share this photo",
        "Check your connection and try again.",
      );
    } finally {
      sharing.current = false;
      if (destination.exists) destination.delete();
    }
  };

  const handleSetStamp = async () => {
    if (!issue || !activePhoto) return;
    try {
      await setFeaturedStamp(issue.id, activePhoto.id);
      scrollToIndex(0);
    } catch {
      Alert.alert("Could not set cover", "Please try again.");
      return;
    }
    setJustSetStampId(activePhoto.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
  };

  const handleEditChapter = () => {
    if (!issue) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    startDraftFromIssue(issue.id, activeCheckIn?.id);
    router.push("/edit-issue");
  };

  const toggleSheet = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setExpanded((prev) => !prev);
  };

  if (!issue || !activePhoto) {
    return (
      <View style={[styles.container, styles.centerAll]}>
        <StatusBar style="light" />
        <Text style={styles.emptyText}>No photos in this issue.</Text>
        <Text onPress={handleClose} style={{ color: "white", padding: 24 }}>
          Close
        </Text>
      </View>
    );
  }

  const isFeatured = activePhoto.isFeaturedStamp;
  const stampLabel = isFeatured
    ? justSetStampId === activePhoto.id
      ? "Stamp Updated"
      : "Globe Stamp"
    : "Set as Stamp";

  const chapterHeadline =
    activeCheckIn?.headline || activePhoto.title || issue.title;
  const chapterTimestamp =
    activeCheckIn?.visitedAtLabel ||
    activePhoto.takenAt ||
    issue.dateRangeLabel;
  const chapterStory =
    activeCheckIn?.story ||
    activePhoto.caption ||
    `Captured in ${issue.title}.`;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Top Dark Liquid Glass Controls — Close, Counter Pill, Share (NO HEART ICON) */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <LiquidGlass
          tint="dark"
          isInteractive
          borderRadius={radius.pill}
          style={styles.circleGlass}
        >
          <Pressable
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Close lightbox"
            style={({ pressed }) => [
              styles.circleBtn,
              pressed && { opacity: 0.7 },
            ]}
          >
            <AppIcon
              name="close"
              size={18}
              weight="semibold"
              color={colors.white}
            />
          </Pressable>
        </LiquidGlass>

        <LiquidGlass
          tint="dark"
          borderRadius={radius.pill}
          style={styles.counterPill}
        >
          <Text style={styles.counterText}>
            {activeIndex + 1} / {photos.length}
          </Text>
        </LiquidGlass>

        <LiquidGlass
          tint="dark"
          isInteractive
          borderRadius={radius.pill}
          style={styles.circleGlass}
        >
          <Pressable
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Share photo"
            style={({ pressed }) => [
              styles.circleBtn,
              pressed && { opacity: 0.7 },
            ]}
          >
            <AppIcon
              name="share"
              size={18}
              weight="medium"
              color={colors.white}
            />
          </Pressable>
        </LiquidGlass>
      </View>

      {/* Swipeable Horizontal Polaroid Carousel with Peeking Edges */}
      <View
        style={[
          styles.carouselStage,
          {
            paddingTop: 10,
            paddingBottom: compactHeight + 12,
          },
        ]}
      >
        <FlatList
          ref={listRef}
          data={photos}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={snapInterval}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: snapInterval,
            offset: snapInterval * index,
            index,
          })}
          contentContainerStyle={{
            paddingHorizontal: sideInset,
            alignItems: "center",
          }}
          ItemSeparatorComponent={() => (
            <View style={{ width: CARD_SPACING }} />
          )}
          onScroll={handleScroll}
          onMomentumScrollEnd={handleScroll}
          scrollEventThrottle={16}
          renderItem={({ item, index }) => {
            const tilt = index % 3 === 0 ? -1.1 : index % 3 === 1 ? 1.1 : -0.6;
            const pad = Math.max(10, Math.round(cardWidth * 0.044));
            const chinPad = Math.max(40, Math.round(cardHeight * 0.145));
            return (
              <View
                style={[
                  styles.polaroidSlide,
                  {
                    width: cardWidth,
                    height: cardHeight,
                    paddingTop: pad,
                    paddingHorizontal: pad,
                    paddingBottom: chinPad,
                    transform: [{ rotate: `${tilt}deg` }],
                  },
                ]}
              >
                <Image
                  source={{ uri: item.url }}
                  style={styles.polaroidImage}
                  contentFit="cover"
                  transition={200}
                />
                <View
                  style={[
                    styles.polaroidChin,
                    { left: pad + 2, right: pad + 2 },
                  ]}
                >
                  <Text numberOfLines={1} style={styles.polaroidCaption}>
                    {item.caption || item.title}
                  </Text>
                  {item.isFeaturedStamp ? (
                    <Text style={styles.stampBadge}>STAMP</Text>
                  ) : null}
                </View>
              </View>
            );
          }}
        />

        {/* Pagination Dots (hidden when story sheet is expanded so they never bleed through) */}
        {photos.length > 1 && !expanded && (
          <View style={styles.dotsRow}>
            {photos.map((p, idx) => {
              const active = idx === activeIndex;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => scrollToIndex(idx)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Photo ${idx + 1}`}
                  style={[styles.dot, active && styles.dotActive]}
                />
              );
            })}
          </View>
        )}
      </View>

      {/* Edge-to-Edge Scrollable Liquid Glass Bottom Sheet (anchored flush bottom) */}
      <Animated.View style={[styles.sheetOuter, animatedSheetStyle]}>
        {/* Non-interactive Liquid Glass backdrop so taps & pan gestures pass cleanly to sheet controls */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <LiquidGlass tint="dark" borderRadius={0} style={styles.sheetGlass}>
            <View style={styles.sheetBackdropFill} />
          </LiquidGlass>
        </View>

        <View style={styles.sheetInnerScrim}>
          {/* Draggable & Tappable Grabber + Header */}
          <GestureDetector gesture={sheetPanGesture}>
            <View>
              <Pressable
                onPress={toggleSheet}
                hitSlop={{ top: 10, bottom: 10, left: 40, right: 40 }}
                accessibilityRole="button"
                accessibilityLabel={
                  expanded ? "Collapse story sheet" : "Expand story sheet"
                }
                testID="lightbox-sheet-grabber"
                style={styles.grabberArea}
              >
                <View style={styles.grabberPill} />
              </Pressable>

              <Pressable onPress={toggleSheet} style={styles.sheetHeader}>
                <View style={styles.sheetMetaRow}>
                  <Text style={styles.sheetMetaText}>
                    {issue.cityName.toUpperCase()}
                    {activeCheckIn?.spotName
                      ? ` · ${activeCheckIn.spotName.toUpperCase()}`
                      : ""}
                  </Text>
                  <Text style={styles.sheetMetaText}>{chapterTimestamp}</Text>
                </View>
                <Text
                  style={styles.sheetHeadline}
                  numberOfLines={expanded ? 3 : 1}
                >
                  {chapterHeadline}
                </Text>
              </Pressable>
            </View>
          </GestureDetector>

          {/* Scrollable Full Chapter Story */}
          <ScrollView
            style={styles.storyScroll}
            contentContainerStyle={styles.storyScrollContent}
            showsVerticalScrollIndicator
            indicatorStyle="white"
          >
            <Text style={styles.sheetStory}>{chapterStory}</Text>
          </ScrollView>

          {/* Monochrome Bottom Action Buttons */}
          <View
            style={[
              styles.actionsRow,
              { paddingBottom: Math.max(18, insets.bottom + 8) },
            ]}
          >
            <Pressable
              onPress={handleSetStamp}
              accessibilityRole="button"
              accessibilityLabel="Set photo as globe stamp"
              style={({ pressed }) => [
                styles.actionBtn,
                isFeatured
                  ? styles.actionBtnConfirmed
                  : styles.actionBtnPrimary,
                pressed && { opacity: 0.82 },
              ]}
            >
              <AppIcon
                name={isFeatured ? "check" : "passport"}
                size={15}
                weight="semibold"
                color={isFeatured ? colors.white : colors.ink}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  isFeatured
                    ? styles.actionBtnTextLight
                    : styles.actionBtnTextDark,
                ]}
              >
                {stampLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleEditChapter}
              accessibilityRole="button"
              accessibilityLabel="Edit Chapter"
              style={({ pressed }) => [
                styles.actionBtn,
                styles.actionBtnSecondary,
                pressed && { opacity: 0.8 },
              ]}
            >
              <AppIcon
                name="edit"
                size={15}
                weight="medium"
                color={colors.white}
              />
              <Text style={[styles.actionBtnText, styles.actionBtnTextLight]}>
                Edit Chapter
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: GALLERY_BG,
  },
  centerAll: {
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: colors.inkInverseSecondary,
    fontSize: 15,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 20,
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
  counterPill: {
    paddingHorizontal: 16,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  counterText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.white,
    fontVariant: ["tabular-nums"],
  },
  carouselStage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  polaroidSlide: {
    backgroundColor: colors.white,
    borderRadius: 4,
    boxShadow: "0 18px 40px rgba(0, 0, 0, 0.52)",
  },
  polaroidImage: {
    flex: 1,
    width: "100%",
    borderRadius: 2,
    backgroundColor: "#1B1D22",
  },
  polaroidChin: {
    position: "absolute",
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  polaroidCaption: {
    flex: 1,
    fontFamily: fonts.serif,
    fontStyle: "italic",
    fontSize: 13,
    color: colors.inkSecondary,
  },
  stampBadge: {
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 14,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  dotActive: {
    width: 20,
    backgroundColor: colors.white,
  },
  sheetOuter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  sheetGlass: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopWidth: 0.75,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderColor: "rgba(255, 255, 255, 0.24)",
  },
  sheetBackdropFill: {
    flex: 1,
  },
  sheetInnerScrim: {
    flex: 1,
    backgroundColor:
      Platform.OS === "android"
        ? "rgba(14, 16, 22, 0.96)"
        : "rgba(10, 12, 18, 0.36)",
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  grabberArea: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 10,
  },
  grabberPill: {
    width: 40,
    height: 4.5,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.44)",
  },
  sheetHeader: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingBottom: 10,
    gap: 5,
  },
  sheetMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sheetMetaText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.9,
    color: "rgba(255, 255, 255, 0.72)",
    textTransform: "uppercase",
  },
  sheetHeadline: {
    fontFamily: fonts.serif,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.white,
  },
  storyScroll: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    flex: 1,
  },
  storyScrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  sheetStory: {
    fontSize: 14.5,
    lineHeight: 22.5,
    color: "rgba(255, 255, 255, 0.92)",
  },
  actionsRow: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.14)",
  },
  actionBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  actionBtnPrimary: {
    backgroundColor: colors.white,
  },
  actionBtnConfirmed: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.34)",
  },
  actionBtnSecondary: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  actionBtnText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  actionBtnTextDark: {
    color: colors.ink,
  },
  actionBtnTextLight: {
    color: colors.white,
  },
});
