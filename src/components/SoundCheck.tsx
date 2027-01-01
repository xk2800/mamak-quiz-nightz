import { useState } from "react";
import type { RoomState } from "../../shared/protocol";

type Answer = "none" | "asked" | "yes" | "no";

/** What the sound check says about the TV screens right now. */
export function soundStatus(sound: RoomState["sound"]): { tone: "ok" | "warn" | "bad"; text: string } {
  if (!sound.on) return { tone: "bad", text: "TV sound is switched off on this laptop." };
  if (sound.tvs === 0) return { tone: "warn", text: "No TV screen is open yet. Open the TV board first." };
  if (sound.tvReady < sound.tvs) {
    const which = sound.tvs === 1 ? "the TV" : `${sound.tvs - sound.tvReady} of ${sound.tvs} TV screens`;
    return { tone: "warn", text: `Sound isn't on yet on ${which}. Press any button on the TV remote, or tap the TV screen once.` };
  }
  return { tone: "ok", text: sound.tvs === 1 ? "The TV says its sound is on." : `All ${sound.tvs} TV screens say their sound is on.` };
}

/**
 * Host laptop, before the game starts: make sure the TV can be heard.
 * It shows whether each TV screen has sound turned on, plays a test chime
 * there, and walks through what to check if nobody hears it.
 */
export function SoundCheck({ sound, onTest, onSoundOn }: {
  sound: RoomState["sound"];
  onTest: () => void;
  onSoundOn: () => void;
}) {
  const [answer, setAnswer] = useState<Answer>("none");
  const test = () => { onTest(); setAnswer("asked"); };

  const status = soundStatus(sound);

  return (
    <section className="soundcheck" aria-label="Sound check">
      <h2>Sound check</h2>
      <p className={`status ${status.tone}`}>{status.text}</p>
      {!sound.on ? (
        <button className="big pri" onClick={onSoundOn}>Turn TV sound on</button>
      ) : answer === "yes" ? (
        <p className="note">Sound checked. You're good to start.</p>
      ) : (
        <div className="row wrap">
          <button className="big pri" onClick={test} disabled={sound.tvs === 0}>Play test sound on the TV</button>
          {answer !== "none" && (
            <>
              <button className="big ok" onClick={() => setAnswer("yes")}>I heard it</button>
              <button className="big bad" onClick={() => setAnswer("no")}>I didn't hear it</button>
            </>
          )}
        </div>
      )}
      {answer === "asked" && <p className="note">The TV also shows "Test sound" on screen, so you can tell the message got there even if it's quiet.</p>}
      {answer === "no" && (
        <ol className="tips">
          <li><b>Did "Test sound" show on the TV?</b> If not, reload the TV page and check it shows this room's code.</li>
          <li><b>Turn sound on at the TV:</b> press any button on the remote or tap the screen once. The yellow note on this laptop goes away when it works.</li>
          <li><b>Volume:</b> turn the TV's or tablet's volume up, and check it isn't muted. On an iPad or iPhone, also check Silent Mode in Control Centre.</li>
          <li><b>Where the sound goes:</b> a Mac using AirPlay as a second display keeps the sound on the Mac unless you pick the TV in Control Centre. With HDMI, set the laptop's sound output to the TV. Casting a whole screen may not send sound; cast the tab instead.</li>
          <li><b>Still nothing?</b> The TV's browser may not allow sound. Open the TV board in another browser or on another device, like a laptop plugged into the TV.</li>
        </ol>
      )}
    </section>
  );
}
