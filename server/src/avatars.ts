// The avatar ids a student can choose. Keep in sync with client/src/components/Avatar.tsx.
export const AVATARS = ["fox", "panda", "cat", "lion", "rabbit", "koala", "tiger", "frog", "robot", "unicorn", "monkey", "octopus"] as const;
export type AvatarId = (typeof AVATARS)[number];
