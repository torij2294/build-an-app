import { useState, useRef, useEffect } from "react";
import {
  Alert,
  Text,
  View,
  Keyboard,
  Platform,
  Pressable,
  Image,
} from "react-native";
import { usePreventRemove, useRouter } from "expo-router";
import { randomUUID } from "expo-crypto";
import * as Location from "expo-location";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
} from "expo-audio";
import { usePostmark, type Form } from "@/context/postmark-context";
import { Sheet, Field, Action, ui, feedback } from "@/components/form";
import { VoiceNote } from "@/components/voice-note";

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export function CheckInScreen({ edit = false }: { edit?: boolean }) {
  const router = useRouter();
  const { save, editing, getIssueById } = usePostmark();
  const [old] = useState(() => (edit ? editing : undefined));
  const issue = old ? getIssueById(old.id) : undefined;
  const [city, place] = useState(old?.city || ""),
    [country, nation] = useState(old?.country || "");
  const [lat, latitude] = useState(old ? String(old.lat) : ""),
    [lon, longitude] = useState(old ? String(old.lon) : "");
  const [headline, title] = useState(old?.headline || ""),
    [story, write] = useState(old?.story || "");
  const [date, visit] = useState(old?.visited_at || today());
  const [photos, attach] = useState<Form["photos"]>(
    () => issue?.photos.map((p) => ({ id: p.id, uri: p.url })) || [],
  );
  const [audio, voice] = useState<Form["audio"]>(() =>
    old?.audio && issue?.audio ? { id: old.audio, uri: issue.audio } : null,
  );
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, record] = useState(false),
    [pending, wait] = useState(false);
  const active = useRef(false);
  useEffect(
    () => () => {
      if (active.current)
        void recorder
          .stop()
          .catch(() => {})
          .finally(() => setAudioModeAsync({ allowsRecording: false }));
    },
    [recorder],
  );
  const [leaving, leave] = useState(false);
  const dirty =
    lat !== (old ? String(old.lat) : "") ||
    lon !== (old ? String(old.lon) : "") ||
    recording ||
    city !== (old?.city ?? "") ||
    country !== (old?.country ?? "") ||
    headline !== (old?.headline ?? "") ||
    story !== (old?.story ?? "") ||
    date !== (old?.visited_at ?? today()) ||
    photos.map((p) => p.id).join() !== (old?.photos ?? []).join() ||
    audio?.id !== (old?.audio ?? undefined);
  const disablePrevention = usePreventRemove(
    !leaving && (pending || dirty),
    ({ repeat }) => {
      if (pending) return;
      Alert.alert(
        "Discard changes?",
        "Your saved journal will stay as it was.",
        [
          { text: "Keep editing", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              leave(true);
              repeat();
            },
          },
        ],
      );
    },
  );
  if (edit && !old)
    return (
      <Sheet>
        <Text>Choose a journal entry first.</Text>
        <Action
          label="Back to journal"
          onPress={() => router.replace("/issues")}
        />
      </Sheet>
    );
  async function lookup() {
    if (!city.trim() || !country.trim())
      throw Error("Enter a city and country first.");
    if (
      Platform.OS === "android" &&
      !(await Location.requestForegroundPermissionsAsync()).granted
    )
      throw Error(
        "Android requires location permission for lookup. You can also enter coordinates below.",
      );
    const [point] = await Location.geocodeAsync(
      city.trim() + ", " + country.trim(),
    );
    if (!point)
      throw Error(
        "No matching place. Check the spelling or enter coordinates below.",
      );
    latitude(point.latitude.toFixed(5));
    longitude(point.longitude.toFixed(5));
    feedback();
  }
  async function pick(camera = false) {
    const result = camera
      ? await Picker.launchCameraAsync({ mediaTypes: ["images"] })
      : await Picker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: true,
          selectionLimit: 8 - photos.length,
        });
    if (result.canceled) return;
    const items: Form["photos"] = [];
    for (const photo of result.assets.slice(0, 8 - photos.length)) {
      const manipulator = ImageManipulator.manipulate(photo.uri);
      if (Math.max(photo.width, photo.height) > 1600)
        manipulator.resize(
          photo.width > photo.height ? { width: 1600 } : { height: 1600 },
        );
      const rendered = await manipulator.renderAsync();
      const jpeg = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.82,
      });
      items.push({ id: randomUUID(), uri: jpeg.uri, local: true });
    }
    attach((current) => [...current, ...items].slice(0, 8));
    feedback();
  }
  async function toggleRecord() {
    if (recording) {
      try {
        await recorder.stop();
        if (!recorder.uri) throw Error("No audio was recorded.");
        voice({ id: randomUUID(), uri: recorder.uri, local: true });
      } finally {
        active.current = false;
        record(false);
        await setAudioModeAsync({ allowsRecording: false });
      }
    } else {
      if (!(await requestRecordingPermissionsAsync()).granted)
        throw Error("Allow microphone access in Settings to add a voice note.");
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
      try {
        await recorder.prepareToRecordAsync();
        recorder.record();
        active.current = true;
        record(true);
      } catch (e) {
        await setAudioModeAsync({ allowsRecording: false });
        throw e;
      }
    }
  }
  const exclusive = (task: () => Promise<void>) => async () => {
    if (pending) return;
    wait(true);
    try {
      await task();
    } finally {
      wait(false);
    }
  };
  async function submit() {
    Keyboard.dismiss();
    if (!city.trim() || !country.trim() || !headline.trim() || !story.trim())
      throw Error("Add a city, country, title and memory.");
    const point = new Date(date + "T12:00:00Z");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      isNaN(+point) ||
      point.toISOString().slice(0, 10) !== date
    )
      throw Error("Use a real date in YYYY-MM-DD format.");
    const x = Number(lat.replace(",", ".")),
      y = Number(lon.replace(",", "."));
    if (
      !lat.trim() ||
      !lon.trim() ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      Math.abs(x) > 90 ||
      Math.abs(y) > 180
    )
      throw Error("Find your city on the globe or enter valid coordinates.");
    await save(
      {
        city: city.trim(),
        country: country.trim(),
        headline: headline.trim(),
        story: story.trim(),
        lat: x,
        lon: y,
        photos,
        audio,
        visited_at: date,
      },
      old,
    );
    feedback("success");
    leave(true);
    disablePrevention();
    router.dismiss();
  }
  return (
    <Sheet>
      <View style={ui.row}>
        <Text style={ui.title}>{old ? "Edit dispatch" : "New check-in"}</Text>
        <Action
          label="Cancel"
          quiet
          onPress={() => router.back()}
          disabled={pending}
        />
      </View>
      <Field
        editable={!pending}
        label="City"
        testID="city"
        value={city}
        maxLength={100}
        onChangeText={(s) => {
          place(s);
          latitude("");
          longitude("");
        }}
      />
      <Field
        editable={!pending}
        label="Country"
        testID="country"
        value={country}
        maxLength={100}
        onChangeText={(s) => {
          nation(s);
          latitude("");
          longitude("");
        }}
      />
      <Action
        label="Find on the globe"
        quiet
        disabled={pending}
        onPress={exclusive(lookup)}
      />
      <View style={ui.row}>
        <Field
          editable={!pending}
          label="Latitude"
          testID="latitude"
          value={lat}
          maxLength={15}
          onChangeText={latitude}
          keyboardType="numbers-and-punctuation"
        />
        <Field
          editable={!pending}
          label="Longitude"
          testID="longitude"
          value={lon}
          maxLength={15}
          onChangeText={longitude}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <Field
        editable={!pending}
        label="Visit date"
        value={date}
        maxLength={10}
        placeholder="YYYY-MM-DD"
        onChangeText={visit}
      />
      <Field
        editable={!pending}
        label="Title"
        testID="headline"
        value={headline}
        onChangeText={title}
        maxLength={150}
      />
      <Field
        editable={!pending}
        label="Memory"
        testID="story"
        multiline
        maxLength={20000}
        value={story}
        onChangeText={write}
        placeholder="What do you want to remember?"
      />
      <View style={ui.row}>
        <Text style={ui.label}>Photos · {photos.length} / 8</Text>
        {photos.length < 8 && (
          <>
            <Action
              label="Add photos"
              quiet
              disabled={pending}
              onPress={exclusive(() => pick())}
            />
            <Action
              label="Camera"
              quiet
              disabled={pending}
              onPress={exclusive(() => pick(true))}
            />
          </>
        )}
      </View>
      {!!photos.length && (
        <Text style={ui.body}>
          The first photo is your stamp. Tap a photo to make it the cover.
        </Text>
      )}
      <View style={ui.row}>
        {photos.map((photo, i) => (
          <View key={photo.id}>
            <Pressable
              disabled={pending}
              accessibilityRole="button"
              accessibilityLabel={"Use photo " + (i + 1) + " as cover"}
              onPress={() => {
                feedback();
                attach([photo, ...photos.filter((p) => p !== photo)]);
              }}
            >
              <Image
                source={{ uri: photo.uri }}
                style={{ width: 122, height: 125, borderRadius: 12 }}
              />
            </Pressable>
            <Action
              label="Remove"
              danger
              quiet
              disabled={pending}
              onPress={() => attach(photos.filter((p) => p !== photo))}
            />
          </View>
        ))}
      </View>
      {audio && !recording ? (
        <>
          <VoiceNote uri={audio.uri} />
          <Action
            danger
            quiet
            label="Remove voice note"
            disabled={pending}
            onPress={() => voice(null)}
          />
        </>
      ) : (
        <Action
          quiet
          danger={recording}
          label={recording ? "Stop recording" : "Record a voice note"}
          disabled={pending}
          onPress={() => exclusive(toggleRecord)()}
        />
      )}
      <Action
        label={old ? "Save changes" : "Save check-in"}
        id="save-entry"
        disabled={pending || recording}
        onPress={exclusive(submit)}
      />
    </Sheet>
  );
}
