/** A key combination, one key cap each. */
export function Keys({ keys, size = "md" }: { keys: string[]; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`keys keys-${size}`} aria-label={keys.join("+")}>
      {keys.map(key => <kbd key={key} aria-hidden>{key}</kbd>)}
    </span>
  );
}
