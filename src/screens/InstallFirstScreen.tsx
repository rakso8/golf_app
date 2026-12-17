// Installera först (SPEC.md §7.1): shown in a normal Safari tab on iPhone.
// Nothing is saved here: the database isn't even opened.

import { AddSquare, ShareIos } from '../components/Icons.tsx';
import { Hero, Sheet } from '../components/ui.tsx';

export function InstallFirstScreen() {
  return (
    <div className="screen">
      <Hero>
        <div className="k">Installera först</div>
        <h1>Umbriago</h1>
        <p style={{ marginTop: 12, color: 'var(--hero-text2)', fontSize: 15, maxWidth: '17rem' }}>Lägg appen på hemskärmen och öppna den därifrån. Då fungerar den utan nät och sparar allt.</p>
      </Hero>
      <Sheet>
        <div className="list steps">
          <div className="li">
            <span className="stepnum">1</span>
            <div className="grow">
              Tryck på <b>Dela</b>{' '}
              <span className="inline-ico">
                <ShareIos size={20} />
              </span>{' '}
              i Safari (längst ner, eller uppe till höger på iPad).
            </div>
          </div>
          <div className="li">
            <span className="stepnum">2</span>
            <div className="grow">
              Bläddra ner och välj <b>Lägg till på hemskärmen</b>{' '}
              <span className="inline-ico">
                <AddSquare size={20} />
              </span>
              .
            </div>
          </div>
          <div className="li">
            <span className="stepnum">3</span>
            <div className="grow">
              Se till att <b>Öppna som webbapp</b> är <b>på</b>. Namnet ska vara ”Umbriago”.
            </div>
          </div>
          <div className="li">
            <span className="stepnum">4</span>
            <div className="grow">
              Tryck <b>Lägg till</b> och öppna sedan <b>Umbriago</b> från hemskärmen.
            </div>
          </div>
        </div>
        <div className="foot">
          Ingenting sparas här i Safari. Appen på hemskärmen har sin egen lagring, skild från Safari. Tar du bort appen från hemskärmen försvinner dess data, så gör en säkerhetskopia ibland (finns i appen).
        </div>
      </Sheet>
    </div>
  );
}
