/** The rules in a few lines, so nobody has to ask what a sip is. */
export function HowTo({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`howto${compact ? " compact" : ""}`} aria-label="How to play">
      <h2>How to play</h2>
      <ol>
        <li><b>Buzz first.</b> When a question shows up, hit the buzz button on your phone. Fastest finger gets to answer.</li>
        <li><b>Right answer:</b> you win the tile's points.</li>
        <li><b>Wrong answer:</b> you lose those points and take that tile's sips of your drink. Every tile says how many, from 1 to 3.</li>
      </ol>
      <p className="note">Any drink works. Teh tarik, kopi ais or Milo all count. Your phone keeps track of the sips you've taken.</p>
    </section>
  );
}
