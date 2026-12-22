import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Action } from "./form";
export function VoiceNote({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  return (
    <Action
      label={status.playing ? "Pause voice note" : "Play voice note"}
      onPress={async () => {
        if (!status.isLoaded)
          throw Error("Audio is still loading. Retry in a moment.");
        if (status.playing) player.pause();
        else {
          if (
            status.didJustFinish ||
            status.currentTime >= status.duration - 0.06
          )
            await player.seekTo(0);
          player.play();
        }
      }}
    />
  );
}
