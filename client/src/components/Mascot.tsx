import { Mood, mascotSvg } from "./mascotSvg";

export type { Mood };

// Gyani the owl. Use mood to match the moment: happy, think, cheer, sleepy or oops.
export default function Mascot({ mood = "happy", size = 120, float = false, label }: { mood?: Mood; size?: number; float?: boolean; label?: string }) {
  return (
    <span
      className={"mascot" + (float ? " float" : "")}
      style={{ width: size, height: (size * 170) / 160 }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: mascotSvg(mood) }}
    />
  );
}
