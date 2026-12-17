// Säkerhetskopia (SPEC.md §7.11): export through the share sheet / download;
// import with Slå ihop (preview first) or Ersätt allt (confirm).

import { useRef, useState } from 'react';
import { confirmDialog, messageDialog } from '../components/Dialog.tsx';
import { Download, Upload } from '../components/Icons.tsx';
import { backupNow, BACKUP_DAYS, PageHeader, Sheet } from '../components/ui.tsx';
import { applyMerge, BackupError, parseBackup, previewMerge, replaceAll, visibleCounts, type BackupFile, type MergePreview, type RecordKind } from '../db/backup.ts';
import { useLastBackupAt } from '../db/hooks.ts';
import { daysSince, formatIsoDate } from '../lib/format.ts';
import { isIOS } from '../lib/platform.ts';

const KIND_LABEL: Record<RecordKind, string> = { players: 'Spelare', courses: 'Banor', rounds: 'Rundor' };

function lastText(last: string | null | undefined) {
  if (last === undefined) return '';
  if (last === null) return 'Aldrig';
  const d = daysSince(last);
  const ago = d === 0 ? 'idag' : d === 1 ? 'igår' : `för ${d} dagar sedan`;
  return `${formatIsoDate(last)} (${ago})`;
}

function PreviewTable({ preview }: { preview: MergePreview }) {
  const cols = [
    ['new', 'Nya'],
    ['updated', 'Uppdat.'],
    ['unchanged', 'Oförändr.'],
    ['deleted', 'Raderade'],
  ] as const;
  return (
    <div className="sc-wrap">
      <table className="sc" style={{ margin: 0, width: '100%' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }} />
            {cols.map(([, l]) => (
              <th key={l}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(Object.keys(KIND_LABEL) as RecordKind[]).map((k) => (
            <tr key={k}>
              <td style={{ textAlign: 'left', fontWeight: 600 }}>{KIND_LABEL[k]}</td>
              {cols.map(([c]) => (
                <td key={c} style={{ fontWeight: preview[k][c] ? 700 : 400, color: preview[k][c] ? 'var(--text)' : 'var(--text3)' }}>
                  {preview[k][c]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BackupScreen() {
  const last = useLastBackupAt();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; data: BackupFile } | null>(null);
  const [preview, setPreview] = useState<MergePreview | null>(null);
  const [busy, setBusy] = useState(false);

  const old = last === null || (last !== undefined && daysSince(last) > BACKUP_DAYS);

  const onPick = async (f: File | undefined) => {
    if (!f) return;
    setPreview(null);
    try {
      const data = parseBackup(await f.text());
      setFile({ name: f.name, data });
    } catch (e) {
      setFile(null);
      await messageDialog('Filen kunde inte importeras', e instanceof BackupError ? e.message : String(e));
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onMergePreview = async () => {
    if (!file) return;
    setPreview(await previewMerge(file.data));
  };

  const onMerge = async () => {
    if (!file) return;
    setBusy(true);
    try {
      await applyMerge(file.data);
      setFile(null);
      setPreview(null);
      await messageDialog('Klart', 'Filen är ihopslagen med datan på den här enheten.');
    } catch (e) {
      await messageDialog('Det gick inte att slå ihop', String(e));
    } finally {
      setBusy(false);
    }
  };

  const onReplace = async () => {
    if (!file) return;
    const c = visibleCounts(file.data);
    const ok = await confirmDialog({
      title: 'Ersätta allt?',
      message: `All data på den här enheten (spelare, banor och rundor) byts ut mot filens innehåll: ${c.players} spelare, ${c.courses} ${c.courses === 1 ? 'bana' : 'banor'} och ${c.rounds} ${c.rounds === 1 ? 'runda' : 'rundor'}.\n\nDet går inte att ångra.`,
      confirmLabel: 'Ersätt allt',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await replaceAll(file.data);
      setFile(null);
      setPreview(null);
      await messageDialog('Klart', 'Datan är ersatt med innehållet i filen.');
    } catch (e) {
      await messageDialog('Det gick inte att ersätta', String(e));
    } finally {
      setBusy(false);
    }
  };

  const fc = file ? visibleCounts(file.data) : null;

  return (
    <div className="screen">
      <PageHeader title="Säkerhetskopia" />
      <Sheet>
        <div className="list">
          <div className="li">
            <div className="grow t">Senaste säkerhetskopia</div>
            <span className="v" style={old ? { color: 'var(--warn)', fontWeight: 600 } : undefined}>
              {lastText(last)}
            </span>
          </div>
        </div>
        <div className="foot">
          All data finns bara på den här enheten. {isIOS() ? 'Tar du bort appen från hemskärmen försvinner datan, så spara en kopia ibland.' : 'Spara en kopia ibland.'} Appen påminner efter {BACKUP_DAYS} dagar.
        </div>

        <div className="sec">
          <div className="sec-label">Exportera</div>
          <div className="pad">
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await backupNow();
                setBusy(false);
              }}
            >
              <Upload /> Exportera
            </button>
          </div>
          <div className="foot">
            {isIOS()
              ? 'Delningsmenyn öppnas. Välj ”Spara i Filer” och sedan iCloud Drive, så finns kopian kvar även om telefonen byts ut.'
              : 'Filen sparas i mappen Hämtade filer. Lägg den gärna i molnet (OneDrive, iCloud Drive) för säkerhets skull.'}
          </div>
        </div>

        <div className="sec">
          <div className="sec-label">Importera</div>
          <div className="pad">
            <button type="button" className="btn secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
              <Download /> Välj fil att importera
            </button>
            <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={(e) => void onPick(e.target.files?.[0])} />
          </div>
          <div className="foot">En fil som heter ungefär umbriago-2026-12-15.backup.json, från den här eller en annan enhet.</div>
        </div>

        {file && fc && (
          <div className="sec">
            <div className="card">
              <div style={{ fontWeight: 600, wordBreak: 'break-all' }}>{file.name}</div>
              <div className="s" style={{ color: 'var(--text2)', fontSize: 14, marginTop: 2 }}>
                {file.data.exportedAt ? `Sparad ${formatIsoDate(file.data.exportedAt)} · ` : ''}
                {fc.players} spelare · {fc.courses} {fc.courses === 1 ? 'bana' : 'banor'} · {fc.rounds} {fc.rounds === 1 ? 'runda' : 'rundor'}
              </div>

              {!preview ? (
                <>
                  <div style={{ fontSize: 14, color: 'var(--text2)', margin: '14px 0 10px', lineHeight: 1.4 }}>
                    <b style={{ color: 'var(--text)' }}>Slå ihop</b> behåller allt här och tar in det som är nytt eller nyare i filen. <b style={{ color: 'var(--text)' }}>Ersätt allt</b> byter ut allt här mot
                    filen.
                  </div>
                  <div className="btns">
                    <button type="button" className="btn primary" onClick={onMergePreview} disabled={busy}>
                      Slå ihop…
                    </button>
                    <button type="button" className="btn danger" onClick={onReplace} disabled={busy}>
                      Ersätt allt…
                    </button>
                    <button type="button" className="btn small" style={{ alignSelf: 'center', color: 'var(--accent)' }} onClick={() => setFile(null)}>
                      Avbryt
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 14, color: 'var(--text2)', margin: '14px 0 8px' }}>Så här blir det om du slår ihop (inget är ändrat än):</div>
                  <PreviewTable preview={preview} />
                  <div className="foot" style={{ margin: '8px 0 12px' }}>
                    För varje post vinner den som ändrats senast. ”Raderade” är poster som tagits bort på den andra enheten.
                  </div>
                  <div className="btns">
                    <button type="button" className="btn primary" onClick={onMerge} disabled={busy}>
                      Slå ihop nu
                    </button>
                    <button type="button" className="btn small" style={{ alignSelf: 'center', color: 'var(--accent)' }} onClick={() => setPreview(null)}>
                      Tillbaka
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
