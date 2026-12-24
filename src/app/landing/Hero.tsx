import { FooterScene } from "@/components/footer/FooterScene";
import { HeroReveal } from "./HeroReveal";

/**
 * The drawn meadow is the hero. On scroll the title stays put while the hill rises over it,
 * and the turbines and pines, further away, sink behind the crest: that is CSS (home.css). Alex walks across the hill.
 * On phones the scene is a card under the title and nothing moves.
 */
export function Hero() {
  return (
    <div className="avr-hero2">
      <div className="avr-hero2__track">
        <div className="avr-hero2__text">
          <HeroReveal />
        </div>
      </div>
      <div className="avr-hero2__scene">
        <FooterScene walk />
      </div>
    </div>
  );
}
