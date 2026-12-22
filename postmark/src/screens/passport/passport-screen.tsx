import React, { useMemo } from "react";
import {
  Pressable,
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
import { usePostmark } from "@/context/postmark-context";
import { AppIcon } from "@/components/app-icon";
import { FloatingDock } from "@/components/floating-dock";
import { LiquidGlass } from "@/components/liquid-glass";
import { PostageStamp } from "@/components/postage-stamp";
import { PostmarkSeal } from "@/components/postmark-seal";
import { colors, fonts, radius, shadows, typography } from "@/theme";

const PASSPORT_WIDTH = 960;

export function PassportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { issues, track } = usePostmark();

  const sortedIssues = useMemo(
    () => [...issues].sort((a, b) => b.issueNumber - a.issueNumber),
    [issues],
  );

  const stats = useMemo(() => {
    const countrySet = new Set(
      issues.map((i) => i.countryName.trim().toLowerCase()).filter(Boolean),
    );
    const citySet = new Set(
      issues.map((i) => i.cityName.trim().toLowerCase()).filter(Boolean),
    );
    const totalMemories = issues.reduce(
      (sum, iss) => sum + iss.checkIns.length,
      0,
    );

    return [
      { label: "COUNTRIES", value: countrySet.size },
      { label: "CITIES", value: citySet.size },
      { label: "ISSUES", value: issues.length },
      { label: "MEMORIES", value: totalMemories },
    ];
  }, [issues]);

  const horizontalPadding = 20;
  const gridGap = 14;
  const effectiveWidth = Math.min(windowWidth, PASSPORT_WIDTH);
  const columns = effectiveWidth >= 736 ? 4 : effectiveWidth >= 600 ? 3 : 2;
  const cardWidth = Math.floor(
    (effectiveWidth - horizontalPadding * 2 - gridGap * (columns - 1)) /
      columns,
  );
  const stampWidth = Math.min(116, Math.max(92, cardWidth - 46));
  const stampHeight = Math.round(stampWidth * 1.24);

  const handleOpenSettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push("/settings");
  };

  const handleOpenIssue = (issueId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    track("passport_stamp_opened", { issueId });
    router.push({ pathname: "/issue/[cityId]", params: { cityId: issueId } });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View>
          <Text style={styles.headerKicker}>POSTMARK PASSPORT</Text>
          <Text style={styles.title}>Stamp Book</Text>
        </View>

        <LiquidGlass
          tint="light"
          isInteractive
          borderRadius={radius.pill}
          style={styles.settingsGlass}
        >
          <Pressable
            onPress={handleOpenSettings}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            style={({ pressed }) => [
              styles.settingsBtn,
              pressed && { opacity: 0.68 },
            ]}
          >
            <AppIcon
              name="settings"
              size={19}
              weight="medium"
              color={colors.ink}
            />
          </Pressable>
        </LiquidGlass>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 116 },
        ]}
      >
        {/* Crisp Monochrome 4-Column Stats Bar */}
        <View style={styles.statsBar}>
          {stats.map((stat, idx) => (
            <React.Fragment key={stat.label}>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
              {idx < stats.length - 1 ? (
                <View style={styles.statDivider} />
              ) : null}
            </React.Fragment>
          ))}
        </View>

        {/* Section Kicker */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionKicker}>COLLECTED STAMPS</Text>
          <Text style={styles.sectionCount}>
            {sortedIssues.length}{" "}
            {sortedIssues.length === 1 ? "STAMP" : "STAMPS"}
          </Text>
        </View>

        {!issues.length && (
          <Text style={{ color: colors.inkSecondary }}>
            Save a check-in to collect your first stamp.
          </Text>
        )}
        <View style={styles.grid}>
          {sortedIssues.map((issue, idx) => {
            const isLeft = idx % 2 === 0;
            const stampTilt = isLeft ? -1.4 : 1.4;
            const sealTilt = isLeft ? 15 : -13;
            const issueNo = String(issue.issueNumber).padStart(2, "0");

            return (
              <View key={issue.id} style={{ width: cardWidth }}>
                <Pressable
                  onPress={() => handleOpenIssue(issue.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${issue.cityName}, ${issue.countryName} stamp`}
                  style={({ pressed }) => [
                    styles.stampCard,
                    pressed && styles.stampCardPressed,
                  ]}
                >
                  {/* Perforated Postage Stamp + Rotated Charcoal Ink Cancellation Seal */}
                  <View style={styles.stampStage}>
                    <View
                      style={{ transform: [{ rotate: `${stampTilt}deg` }] }}
                    >
                      <PostageStamp
                        uri={issue.featuredPhotoUrl}
                        width={stampWidth}
                        height={stampHeight}
                      />
                    </View>

                    <View
                      pointerEvents="none"
                      style={[
                        styles.sealOverlay,
                        { transform: [{ rotate: `${sealTilt}deg` }] },
                      ]}
                    >
                      <PostmarkSeal
                        city={issue.cityName}
                        dateLabel={issue.postmarkDateLabel}
                        size={58}
                      />
                    </View>
                  </View>

                  {/* City & Country Caption */}
                  <View style={styles.stampCaptionWrap}>
                    <Text style={styles.stampCity} numberOfLines={1}>
                      {issue.cityName}
                    </Text>
                    <View style={styles.stampSubRow}>
                      <Text style={styles.stampCountry} numberOfLines={1}>
                        {issue.countryName}
                      </Text>
                      <Text style={styles.stampIssueNo}>NO. {issueNo}</Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <FloatingDock activeTab="passport" darkSurface={false} />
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
    maxWidth: PASSPORT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerKicker: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: colors.inkMuted,
    marginBottom: 2,
  },
  title: {
    ...typography.masthead,
    fontSize: 32,
  },
  settingsGlass: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    width: "100%",
    maxWidth: PASSPORT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  statsBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingVertical: 15,
    paddingHorizontal: 6,
    marginBottom: 24,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  statValue: {
    fontFamily: fonts.serif,
    fontSize: 21,
    fontWeight: "700",
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.9,
    color: colors.inkSecondary,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.hairline,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  sectionKicker: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: colors.inkSecondary,
  },
  sectionCount: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.inkMuted,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  stampCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 14,
    alignItems: "center",
    boxShadow: shadows.card,
  },
  stampCardPressed: {
    backgroundColor: colors.surfaceSoft,
  },
  stampStage: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 12,
    paddingBottom: 12,
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: colors.surfaceSoft,
    position: "relative",
  },
  sealOverlay: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 58,
    height: 58,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.84)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  stampCaptionWrap: {
    width: "100%",
    gap: 2,
  },
  stampCity: {
    fontFamily: fonts.serif,
    fontSize: 17.5,
    fontWeight: "700",
    letterSpacing: -0.2,
    color: colors.ink,
  },
  stampSubRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  stampCountry: {
    flex: 1,
    fontSize: 12.5,
    color: colors.inkSecondary,
  },
  stampIssueNo: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    fontWeight: "600",
    letterSpacing: 0.7,
    color: colors.inkMuted,
  },
});
