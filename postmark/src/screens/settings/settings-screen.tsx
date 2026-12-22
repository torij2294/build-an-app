import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Action, Field, feedback } from "@/components/form";
import { hasObserve } from "@/lib/observe-safe";
import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { AppIcon } from "@/components/app-icon";
import { LiquidGlass } from "@/components/liquid-glass";
import { usePostmark } from "@/context/postmark-context";
import { colors, fonts, radius, spacing } from "@/theme";
import type { CityIssue, UserProfile } from "@/types/postmark";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buildIssuesPdfHtml(issues: CityIssue[], profile: UserProfile): string {
  const generatedDate = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const issueSections = issues
    .map((issue, idx) => {
      const issueNum = String(issue.issueNumber).padStart(2, "0");
      const storiesHtml = issue.checkIns
        .map((chk) => {
          const matchingPhoto = issue.photos.find(
            (p) => p.checkInId === chk.id,
          );
          const photoBlock = matchingPhoto
            ? `
              <figure class="polaroid">
                <img src="${escapeHtml(matchingPhoto.url)}" alt="${escapeHtml(
                  matchingPhoto.title || chk.headline,
                )}" />
                <figcaption>${escapeHtml(
                  matchingPhoto.caption ||
                    matchingPhoto.title ||
                    chk.spotName ||
                    issue.cityName,
                )}</figcaption>
              </figure>
            `
            : "";

          return `
            <article class="story">
              <div class="story-copy">
                <p class="story-meta">${escapeHtml(chk.visitedAtLabel)}${
                  chk.spotName
                    ? ` · ${escapeHtml(chk.spotName.toUpperCase())}`
                    : ""
                }</p>
                <h3>${escapeHtml(chk.headline)}</h3>
                <p class="story-body">${escapeHtml(chk.story)}</p>
              </div>
              ${photoBlock}
            </article>
          `;
        })
        .join("");

      return `
        <section class="issue ${idx > 0 ? "page-break" : ""}">
          <header class="issue-header">
            <div>
              <p class="kicker">POSTMARK · NO. ${issueNum}</p>
              <h2>${escapeHtml(issue.title || `${issue.cityName}, ${issue.countryName}`)}</h2>
              <p class="dates">${escapeHtml(issue.dateRangeLabel)}</p>
            </div>
            <div class="seal">
              <span>${escapeHtml(issue.cityName.toUpperCase())}</span>
              <small>${escapeHtml(issue.postmarkDateLabel)}</small>
            </div>
          </header>
          <div class="stories">${storiesHtml}</div>
        </section>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Postmark — Complete Archive</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 42px 44px;
        background: #FFFFFF;
        color: #111113;
        font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
        line-height: 1.55;
      }
      .cover {
        border-bottom: 1px solid rgba(17, 17, 19, 0.14);
        padding-bottom: 24px;
        margin-bottom: 36px;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
      }
      .cover h1 {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 38px;
        margin: 0 0 6px;
        letter-spacing: -0.8px;
      }
      .cover .byline {
        font-size: 13px;
        color: #636368;
        margin: 0;
      }
      .cover .meta {
        font-family: Menlo, monospace;
        font-size: 10px;
        letter-spacing: 1px;
        text-transform: uppercase;
        color: #636368;
        text-align: right;
      }
      .page-break {
        page-break-before: always;
        padding-top: 8px;
      }
      .issue-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(17, 17, 19, 0.1);
        padding-bottom: 18px;
        margin-bottom: 24px;
      }
      .kicker {
        font-family: Menlo, monospace;
        font-size: 10px;
        letter-spacing: 1.2px;
        color: #636368;
        margin: 0 0 6px;
      }
      .issue-header h2 {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 28px;
        margin: 0 0 4px;
        letter-spacing: -0.4px;
      }
      .dates {
        font-size: 13px;
        color: #636368;
        margin: 0;
      }
      .seal {
        width: 74px;
        height: 74px;
        border-radius: 9999px;
        border: 1.5px solid #1C1C1E;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-family: Menlo, monospace;
        color: #1C1C1E;
        padding: 6px;
      }
      .seal span {
        font-size: 8px;
        font-weight: 700;
        letter-spacing: 0.7px;
      }
      .seal small {
        font-size: 7.5px;
        margin-top: 3px;
        color: #636368;
      }
      .story {
        display: flex;
        gap: 22px;
        align-items: flex-start;
        margin-bottom: 28px;
        page-break-inside: avoid;
      }
      .story-copy {
        flex: 1;
      }
      .story-meta {
        font-family: Menlo, monospace;
        font-size: 9.5px;
        letter-spacing: 0.9px;
        color: #636368;
        margin: 0 0 6px;
      }
      .story h3 {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 19px;
        margin: 0 0 8px;
        line-height: 1.25;
      }
      .story-body {
        font-size: 13.5px;
        color: #242428;
        margin: 0;
      }
      .polaroid {
        width: 176px;
        margin: 0;
        padding: 8px 8px 14px;
        background: #FFFFFF;
        border: 1px solid rgba(17, 17, 19, 0.12);
        box-shadow: 0 6px 16px rgba(17, 17, 19, 0.08);
        flex-shrink: 0;
      }
      .polaroid img {
        width: 100%;
        height: 132px;
        object-fit: cover;
        display: block;
      }
      .polaroid figcaption {
        font-size: 10px;
        color: #636368;
        margin-top: 8px;
        text-align: center;
      }
    </style>
  </head>
  <body>
    <div class="cover">
      <div>
        <h1>Postmark</h1>
        <p class="byline">${escapeHtml(profile.byline)} · ${escapeHtml(profile.displayName)}</p>
      </div>
      <div class="meta">
        <div>${issues.length} COLLECTED ISSUES</div>
        <div>EXPORTED ${escapeHtml(generatedDate.toUpperCase())}</div>
      </div>
    </div>
    ${issueSections}
  </body>
</html>`;
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, issues, updateProfile, signOut, track, deleteAccount } =
    usePostmark();

  const profile = user;
  const [confirm, ask] = useState(false);
  const [password, enter] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile?.displayName ?? "");
  const [draftByline, setDraftByline] = useState(profile?.byline ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const bylineInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const totalStories = useMemo(
    () => issues.reduce((acc, iss) => acc + iss.checkIns.length, 0),
    [issues],
  );

  if (!profile) return null;
  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleToggleEditProfile = () => {
    Haptics.selectionAsync().catch(() => {});
    if (!editingProfile) {
      setDraftName(profile.displayName);
      setDraftByline(profile.byline);
      setEditingProfile(true);
    } else {
      setEditingProfile(false);
    }
  };

  const handleSaveProfile = async () => {
    const cleanName = draftName.trim();
    const cleanByline = draftByline.trim();
    if (!cleanName) {
      Alert.alert(
        "Display Name Required",
        "Please enter a display name for your issues.",
      );
      return;
    }
    setSavingProfile(true);
    try {
      if (
        !(await updateProfile({
          displayName: cleanName,
          byline: cleanByline,
        }))
      )
        return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleCenterStamps = (value: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    updateProfile({ centerReactiveStamps: value });
  };

  const handleSetLabelDensity = (density: "rich" | "minimal") => {
    if (profile.labelDensity === density) return;
    Haptics.selectionAsync().catch(() => {});
    updateProfile({ labelDensity: density });
  };

  const handleExportAllPdf = async () => {
    if (exportingPdf) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setExportingPdf(true);

    try {
      const html = buildIssuesPdfHtml(issues, profile);
      track("issues_pdf_export_started", { issueCount: issues.length });

      if (Platform.OS === "web") {
        await Print.printAsync({ html });
        return;
      }

      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      track("issues_pdf_exported", { issueCount: issues.length });

      const sharingAvailable = await Sharing.isAvailableAsync();
      if (sharingAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Export Postmark Issues (PDF)",
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert(
          "PDF Ready",
          `Exported ${issues.length} Postmark issues to your device cache.`,
        );
      }
    } catch {
      Alert.alert(
        "Export Unavailable",
        "Could not generate the PDF archive right now. Please try again.",
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      Alert.alert("Sign out failed", "Please retry.");
    } finally {
      setSigningOut(false);
    }
  };

  const providerLabel = "Email";
  const initials = getInitials(profile.displayName);

  return (
    <View style={styles.root} testID="settings-screen">
      <StatusBar style="dark" />

      {/* Top Navigation Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <LiquidGlass
          tint="light"
          isInteractive
          borderRadius={radius.pill}
          style={styles.backGlass}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            testID="settings-back-button"
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backBtn,
              pressed && styles.pressedSubtle,
            ]}
          >
            <AppIcon
              name="back"
              size={19}
              color={colors.ink}
              weight="semibold"
            />
          </Pressable>
        </LiquidGlass>

        <Text style={styles.screenTitle} accessibilityRole="header">
          Account
        </Text>

        <View style={styles.topBarSpacer} />
      </View>

      <KeyboardAwareScrollView
        bottomOffset={42}
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.lg) },
        ]}
      >
        {/* Signed-in Traveler Card */}
        <View style={styles.groupCard} testID="settings-profile-card">
          <View style={styles.travelerTopRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>

            <View style={styles.travelerInfo}>
              <Text style={styles.travelerName} numberOfLines={1}>
                {profile.displayName}
              </Text>
              <Text style={styles.travelerEmail} numberOfLines={1}>
                {profile.email}
              </Text>
              {profile.byline ? (
                <Text style={styles.travelerByline} numberOfLines={1}>
                  {profile.byline}
                </Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                editingProfile ? "Cancel editing profile" : "Edit profile"
              }
              testID="settings-edit-profile"
              onPress={handleToggleEditProfile}
              style={({ pressed }) => [
                styles.editPill,
                pressed && styles.pressedSubtle,
              ]}
            >
              {!editingProfile && (
                <AppIcon
                  name="edit"
                  size={12}
                  color={colors.ink}
                  weight="semibold"
                />
              )}
              <Text style={styles.editPillText}>
                {editingProfile ? "Close" : "Edit"}
              </Text>
            </Pressable>
          </View>

          {/* Full-width Sync Status Row (never wraps awkwardly on narrow/Duo widths) */}
          <View
            style={{ paddingHorizontal: 14, paddingBottom: 14, paddingTop: 2 }}
          >
            <View style={styles.syncBadge} testID="settings-sync-badge">
              <View style={styles.syncDot} />
              <Text style={styles.syncBadgeText} numberOfLines={1}>
                {profile.cloudSynced
                  ? `Cloud Synced · ${providerLabel}`
                  : `Local Cache · ${providerLabel}`}
              </Text>
            </View>
          </View>

          {editingProfile && (
            <View style={styles.inlineEditor} testID="settings-profile-editor">
              <View style={styles.editorDivider} />

              <View style={styles.editorField}>
                <Text style={styles.editorLabel}>Display Name</Text>
                <TextInput
                  testID="settings-display-name-input"
                  accessibilityLabel="Display Name"
                  value={draftName}
                  onChangeText={setDraftName}
                  placeholder="Your display name"
                  placeholderTextColor={colors.inkMuted}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => bylineInputRef.current?.focus()}
                  style={styles.editorInput}
                />
              </View>

              <View style={styles.editorField}>
                <Text style={styles.editorLabel}>Newsletter Byline</Text>
                <TextInput
                  ref={bylineInputRef}
                  testID="settings-byline-input"
                  accessibilityLabel="Newsletter Byline"
                  value={draftByline}
                  onChangeText={setDraftByline}
                  placeholder="Your byline"
                  placeholderTextColor={colors.inkMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleSaveProfile}
                  style={styles.editorInput}
                />
              </View>

              <View style={styles.editorActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel"
                  onPress={() => setEditingProfile(false)}
                  style={({ pressed }) => [
                    styles.editorCancelBtn,
                    pressed && styles.pressedSubtle,
                  ]}
                >
                  <Text style={styles.editorCancelText}>Cancel</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save profile changes"
                  testID="settings-save-profile"
                  disabled={savingProfile}
                  onPress={handleSaveProfile}
                  style={({ pressed }) => [
                    styles.editorSaveBtn,
                    pressed && styles.pressedSubtle,
                  ]}
                >
                  {savingProfile ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.editorSaveText}>Save</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* Section: 3D Globe */}
        <Text style={styles.sectionHeader}>3D GLOBE</Text>
        <View style={styles.groupCard}>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <AppIcon name="globe" size={17} color={colors.ink} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Center-Reactive Stamps</Text>
              <Text style={styles.rowSubtitle}>
                Smoothly enlarge stamps nearest the center of Earth
              </Text>
            </View>
            <Switch
              testID="settings-center-stamps-switch"
              accessibilityLabel="Center-Reactive Stamps"
              value={profile.centerReactiveStamps}
              onValueChange={handleToggleCenterStamps}
              trackColor={{ false: "#DCDCE2", true: colors.ink }}
              thumbColor={colors.white}
              ios_backgroundColor="#DCDCE2"
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <AppIcon name="pin" size={17} color={colors.ink} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>City & Landmark Labels</Text>
              <Text style={styles.rowSubtitle}>
                Map density on the 3D globe
              </Text>
            </View>

            <View style={styles.densityToggle}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Rich labels"
                accessibilityState={{
                  selected: profile.labelDensity === "rich",
                }}
                testID="settings-label-density-rich"
                onPress={() => handleSetLabelDensity("rich")}
                style={[
                  styles.densityOption,
                  profile.labelDensity === "rich" && styles.densityOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.densityOptionText,
                    profile.labelDensity === "rich" &&
                      styles.densityOptionTextActive,
                  ]}
                >
                  Rich
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Minimal labels"
                accessibilityState={{
                  selected: profile.labelDensity === "minimal",
                }}
                testID="settings-label-density-minimal"
                onPress={() => handleSetLabelDensity("minimal")}
                style={[
                  styles.densityOption,
                  profile.labelDensity === "minimal" &&
                    styles.densityOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.densityOptionText,
                    profile.labelDensity === "minimal" &&
                      styles.densityOptionTextActive,
                  ]}
                >
                  Minimal
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Section: Data & Session */}
        <Text style={styles.sectionHeader}>DATA & SESSION</Text>
        <View style={styles.groupCard}>
          <View style={styles.row} testID="settings-analytics-row">
            <View style={styles.rowIcon}>
              <AppIcon
                name="check"
                size={16}
                color={colors.syncActive}
                weight="bold"
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Supabase</Text>
              <Text style={styles.rowSubtitle}>Private journal sync</Text>
            </View>
            <View style={styles.statusInline}>
              <View
                style={[
                  styles.syncDot,
                  !hasObserve() && { backgroundColor: "#8b8e95" },
                ]}
              />
              <Text
                style={[
                  styles.statusInlineText,
                  !hasObserve() && { color: "#606773" },
                ]}
              >
                {hasObserve() ? "Expo Observe loaded" : "Observe unavailable"}
              </Text>
            </View>
          </View>

          <View style={styles.rowDivider} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Export All Issues as PDF"
            testID="settings-export-pdf"
            disabled={exportingPdf}
            onPress={handleExportAllPdf}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <View style={styles.rowIcon}>
              <AppIcon name="export" size={17} color={colors.ink} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Export All Issues (PDF)</Text>
              <Text style={styles.rowSubtitle}>
                {issues.length} {issues.length === 1 ? "issue" : "issues"} ·{" "}
                {totalStories} {totalStories === 1 ? "story" : "stories"}
              </Text>
            </View>
            {exportingPdf ? (
              <ActivityIndicator size="small" color={colors.ink} />
            ) : (
              <AppIcon name="forward" size={15} color={colors.inkMuted} />
            )}
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign Out"
            testID="settings-sign-out"
            disabled={signingOut}
            onPress={handleSignOut}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <View style={styles.rowIcon}>
              <AppIcon name="signout" size={17} color={colors.diffRemove} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </View>
            {signingOut ? (
              <ActivityIndicator size="small" color={colors.diffRemove} />
            ) : (
              <AppIcon name="forward" size={15} color={colors.inkMuted} />
            )}
          </Pressable>
        </View>

        {confirm ? (
          <View style={{ gap: 10, padding: 15 }}>
            <Text style={styles.signOutText}>
              Permanently delete this account, all dispatches, photos and voice
              notes? This cannot be undone.
            </Text>
            <Field
              label="Confirm password"
              testID="delete-password"
              autoCapitalize="none"
              secureTextEntry
              value={password}
              onChangeText={enter}
            />
            <Action
              danger
              label="Permanently delete account"
              id="delete-confirm"
              disabled={!password}
              onPress={async () => {
                await deleteAccount(password);
                feedback("success");
              }}
            />
            <Action
              label="Keep account"
              quiet
              onPress={() => {
                ask(false);
                enter("");
              }}
            />
          </View>
        ) : (
          <Action
            id="delete-account"
            label="Delete account"
            danger
            quiet
            onPress={() => ask(true)}
          />
        )}
        <Text style={styles.footerCaption}>POSTMARK · ARCHIVAL EDITION</Text>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md + 4,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
  },
  backGlass: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  screenTitle: {
    fontFamily: fonts.serif,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  topBarSpacer: {
    width: 40,
    height: 40,
  },
  scrollContent: {
    paddingHorizontal: spacing.md + 4,
    paddingTop: spacing.xs,
  },
  sectionHeader: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
    color: colors.inkSecondary,
    marginTop: 24,
    marginBottom: 9,
    marginLeft: 10,
  },
  groupCard: {
    backgroundColor: "#F7F7F9",
    borderRadius: radius.lg,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    overflow: "hidden",
  },
  travelerTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 18,
    gap: 14,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontFamily: fonts.serif,
    fontSize: 19,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: 0.4,
  },
  travelerInfo: {
    flex: 1,
    minWidth: 0,
  },
  travelerName: {
    fontSize: 17.5,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.3,
  },
  travelerEmail: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  travelerByline: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  syncBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderCurve: "continuous",
    backgroundColor: colors.diffAcceptBg,
  },
  syncDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: radius.pill,
    backgroundColor: colors.syncActive,
  },
  syncBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.syncActive,
    letterSpacing: -0.1,
  },
  editPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderCurve: "continuous",
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  editPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
  },
  inlineEditor: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 12,
  },
  editorDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
    marginBottom: 4,
  },
  editorField: {
    gap: 5,
  },
  editorLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkSecondary,
    marginLeft: 2,
  },
  editorInput: {
    height: 44,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.ink,
  },
  editorActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 4,
  },
  editorCancelBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderCurve: "continuous",
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  editorCancelText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.inkSecondary,
  },
  editorSaveBtn: {
    height: 38,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderCurve: "continuous",
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 74,
  },
  editorSaveText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.white,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 58,
  },
  rowPressed: {
    backgroundColor: "rgba(17, 17, 19, 0.04)",
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderCurve: "continuous",
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: "600",
    color: colors.ink,
    letterSpacing: -0.2,
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.inkSecondary,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
    marginLeft: 60,
  },
  valueChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderCurve: "continuous",
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  valueChipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.ink,
  },
  densityToggle: {
    flexDirection: "row",
    backgroundColor: "#EAEAEF",
    borderRadius: radius.pill,
    borderCurve: "continuous",
    padding: 2.5,
  },
  densityOption: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderCurve: "continuous",
  },
  densityOptionActive: {
    backgroundColor: colors.white,
    boxShadow: "0 1px 3px rgba(17, 17, 19, 0.1)",
  },
  densityOptionText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.inkSecondary,
  },
  densityOptionTextActive: {
    fontWeight: "600",
    color: colors.ink,
  },
  statusInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  statusInlineText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.syncActive,
  },
  signOutText: {
    fontSize: 15.5,
    fontWeight: "600",
    color: colors.diffRemove,
    letterSpacing: -0.2,
  },
  footerCaption: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.inkMuted,
    textAlign: "center",
    marginTop: 28,
  },
  pressedSubtle: {
    opacity: 0.72,
  },
});
