# Avvio in un agente cloud

## Passi comuni

1. Crea il nuovo repository GitHub da questo template.
2. Collega quel repository all'agente scelto tramite la sua integrazione GitHub. Concedi accesso solo ai repository necessari.
3. Apri o crea il progetto cloud del repository e verifica che la piattaforma mostri il branch corrente.
4. Incolla il prompt qui sotto se il progetto dell'agente non legge automaticamente `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` o le skill.
5. Segui piano, file modificati e anteprima nell'interfaccia dell'agente. Rivedi il diff prima di autorizzare il commit o il push.

## Prompt iniziale da adattare

> Leggi `README.md`, `AGENTS.md`, `docs/project-brief.md` e le skill pertinenti. Voglio realizzare: **[descrivi qui l'idea]**. Prima di scrivere codice, aiutami a definire persone utenti, problema, obiettivo, vincoli e criteri per capire se il risultato è buono. Aggiorna il brief con le informazioni confermate, poi mostrami le scelte tecniche e un piano breve. Non implementare finché non approvo quel piano. Lavora nel repository collegato. Mostrami i progressi, le modifiche e l'anteprima; non fare commit, push, merge o sincronizzazioni GitHub senza il mio via libera esplicito sul diff appena esaminato.

## Indicazioni per piattaforma

### Claude Code

Collega GitHub a Claude Code e apri il repository da Claude Code on the web o dall'ambiente cloud disponibile nel tuo account. Le regole del progetto sono in `CLAUDE.md`; le skill Claude sono in `.claude/skills/`.

### Codex

Collega GitHub in Codex Cloud, crea o scegli un ambiente per il repository e avvia un task. I task cloud hanno workspace isolati; riprendi il task corretto per continuare modifiche non ancora salvate in Git.

### Antigravity

Crea un progetto Remote Agents, aggiungi il repository GitHub come risorsa e avvia una conversazione. Le skill in `.agents/skills/` sono condivise. Dopo aver scelto lo stack, prepara `.agents/environment.json` in modo che le sessioni nuove possano installare le dipendenze necessarie.

### Google AI Studio Build

In Build mode importa o collega il repository GitHub. Per continuare una sessione collegata a Git, apri il pannello GitHub nelle impostazioni. Esamina le modifiche proposte; con il tuo via libera, usa il pulsante per creare il commit e fare push. Prima di passare a un altro agente, sincronizza gli aggiornamenti del repository e verifica la versione che AI Studio ha caricato.
