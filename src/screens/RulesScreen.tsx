// Regler (SPEC.md §7.10): a short Swedish explanation of Umbriago.

import { PageHeader, Sheet } from '../components/ui.tsx';

export function RulesScreen() {
  return (
    <div className="screen">
      <PageHeader title="Regler" sub="Umbriago i korthet" />
      <Sheet>
        <div className="prose">
          <p>
            Umbriago spelas av fyra spelare i två lag om två: <b className="b-c">Blå</b> och <b className="o-c">Orange</b>. Lagen är desamma hela rundan. Varje spelare får sina extra slag (Slag) och räknar poäng
            som vanligt (Stableford).
          </p>

          <h2>Fyra tävlingar på varje hål</h2>
          <p>Varje tävling ger 1 punkt till det lag som vinner den:</p>
          <ol>
            <li>
              <b>Bästa individuella poäng:</b> den som har flest poäng på hålet. Har spelare från båda lagen samma högsta poäng vinner ingen.
            </li>
            <li>
              <b>Bästa lagpoäng:</b> lagets två poäng ihop. Högst vinner, lika betyder att ingen vinner.
            </li>
            <li>
              <b>Närmast hål:</b> bollen närmast hålet bland bollar som nått green på rätt antal slag: par 3 på 1 slag, par 4 på 2 och par 5 på 3. Ingen som klarat det betyder ingen punkt.
            </li>
            <li>
              <b>Birdie:</b> en spelare går ett slag under par eller bättre, räknat på riktiga slag utan extra slag. Har båda lagen birdie tar de ut varandra. Två birdies i samma lag ger ändå 1 punkt.
            </li>
          </ol>

          <h2>Hålets värde</h2>
          <p>Bara skillnaden räknas: Blås vunna tävlingar minus Oranges.</p>
          <p>
            <b>Alla fyra:</b> vinner ett lag alla fyra tävlingarna räknas hålet dubbelt. Det kräver alltså en birdie.
          </p>

          <h2>Dubbla</h2>
          <ul>
            <li>Bara laget som ligger under får dubbla. När det står lika får ingen.</li>
            <li>Det finns en dubbling för hål 1–9 och en för hål 10–18. En dubbling som inte används på framnian försvinner.</li>
            <li>Dubblingen gäller från hålet där den görs och resten av rundan. Max ×4, eller ×8 på ett hål med alla fyra.</li>
            <li>Den ropas på tee, innan ledande lagets andra boll har landat. Appen litar på spelarna.</li>
            <li>En dubbling som tryckts av misstag kan ångras, men bara så länge du är kvar på det hålet.</li>
          </ul>
          <div className="ex">Exempel: ×4 från dubblingar och alla fyra ger 4 punkter × 4 × 2 = 32.</div>

          <h2>Vem slår ut först</h2>
          <p>Laget som leder slår ut först. När det står lika är ordningen densamma som på förra hålet. På hål 1 är ordningen valfri.</p>

          <h2>Ställning</h2>
          <p>Visas som ”Blå 7 upp”, ”Orange 3 upp” eller ”Lika”.</p>

          <h2>Pengar</h2>
          <p>
            Ni kan välja ett belopp per punkt. Efter rundan betalar <b>varje</b> spelare i förlorande laget hela beloppet (vinstmarginal × insats) till sin motspelare: Blå 1 mot Orange 1 och Blå 2 mot
            Orange 2.
          </p>
          <div className="ex">Exempel: Blå vinner med 21 på 5 kr per punkt. Båda i Orange betalar 105 kr var till sin motspelare i Blå.</div>

          <h2>Poäng (Stableford)</h2>
          <p>
            Poäng = 2 + par + extra slag på hålet − antal slag, men aldrig under 0. En spelare som stryker hålet (plockar upp bollen) får 0 poäng. Extra slag fördelas efter hålens index: index 1 är
            svårast och får extra slag först.
          </p>
        </div>
      </Sheet>
    </div>
  );
}
