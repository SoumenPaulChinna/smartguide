export const AVATARS = [
  { id: "fox", name: "Fox", emoji: "🦊", bg: "#FFE2CC" }, { id: "panda", name: "Panda", emoji: "🐼", bg: "#E4ECF7" },
  { id: "cat", name: "Cat", emoji: "🐱", bg: "#FFF1CC" }, { id: "lion", name: "Lion", emoji: "🦁", bg: "#FFE8A8" },
  { id: "rabbit", name: "Rabbit", emoji: "🐰", bg: "#FFDDE8" }, { id: "koala", name: "Koala", emoji: "🐨", bg: "#E3E8F0" },
  { id: "tiger", name: "Tiger", emoji: "🐯", bg: "#FFE0B8" }, { id: "frog", name: "Frog", emoji: "🐸", bg: "#D9F2C9" },
  { id: "robot", name: "Robot", emoji: "🤖", bg: "#D9ECFF" }, { id: "unicorn", name: "Unicorn", emoji: "🦄", bg: "#EBDDFF" },
  { id: "monkey", name: "Monkey", emoji: "🐵", bg: "#F3E1CF" }, { id: "octopus", name: "Octopus", emoji: "🐙", bg: "#FFD6DE" },
];

export default function Avatar({ id = "fox", size = 40 }: { id?: string; size?: number }) {
  const a = AVATARS.find((x) => x.id === id) ?? AVATARS[0];
  return (
    <span className="av" role="img" aria-label={`${a.name} avatar`} style={{ width: size, height: size, fontSize: size * 0.58, background: a.bg }}>{a.emoji}</span>
  );
}

// A grid of avatars to choose from.
export function AvatarPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="avpick" role="radiogroup" aria-label="Choose your avatar">
      {AVATARS.map((a) => (
        <button key={a.id} type="button" role="radio" aria-checked={value === a.id} aria-label={a.name} className={"avopt" + (value === a.id ? " on" : "")} onClick={() => onChange(a.id)}>
          <Avatar id={a.id} size={46} />
        </button>
      ))}
    </div>
  );
}
