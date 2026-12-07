import { useCallback, useEffect, useState } from "react";
export function useVoice() {
  const synth =
    typeof window.speechSynthesis === "object" ? window.speechSynthesis : null;
  const [voice, setVoice] = useState<SpeechSynthesisVoice>(),
    [on, setOn] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!synth) return;
    const refresh = () =>
      setVoice(synth.getVoices().find((v) => /^ko(?:[-_]|$)/i.test(v.lang)));
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => {
      synth.removeEventListener("voiceschanged", refresh);
      synth.cancel();
    };
  }, [synth]);
  const speak = useCallback(
    (text: string) => {
      if (!synth || !voice) return;
      synth.cancel();
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = "ko-KR";
        utterance.rate = 0.86;
        utterance.onerror = (e) => {
          if (e.error !== "interrupted" && e.error !== "canceled") {
            setFailed(true);
            setOn(false);
          }
        };
        synth.speak(utterance);
      } catch {
        setFailed(true);
        setOn(false);
      }
    },
    [synth, voice],
  );
  function toggle() {
    setFailed(false);
    if (on) synth?.cancel();
    setOn(!on);
  }
  return { available: !!voice, on, toggle, speak, failed };
}
