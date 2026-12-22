# Project Foundry

Base GitHub per iniziare nuovi progetti con agenti di coding. Le regole comuni sono in `AGENTS.md`; le skill sono in `.agents/skills/`. La base è neutrale: scegli dominio e stack all'inizio, poi chiedi all'agente di adattarla. Vercel è un'opzione per progetti web.

## Inizia un progetto

1. Crea un repository nuovo da questo template con **Use this template**.
2. Collega il repository all'agente che userai. Le istruzioni per ogni piattaforma sono in [docs/START-HERE.md](docs/START-HERE.md).
3. Chiedi all'agente di chiarire idea e obiettivi e di compilare [docs/project-brief.md](docs/project-brief.md).
4. Rivedi e approva il brief e il piano prima che inizi a costruire.
5. Segui i progressi nell'interfaccia dell'agente. Usa branch e pull request quando disponibili; registra decisioni e passaggi in GitHub perché gli agenti non condividono le loro chat.
6. Esamina diff, verifiche e anteprima. Dai il via libera alle modifiche specifiche prima di chiedere il commit o il push.
7. Per un progetto web, segui [profiles/web-vercel/vercel-setup.md](profiles/web-vercel/vercel-setup.md). Per le istruzioni generali GitHub, consulta la skill `github-project-setup`.

## Agenti supportati

- **Claude Code:** collega GitHub e avvia una sessione cloud da Claude Code. `CLAUDE.md` richiama le istruzioni condivise.
- **Codex:** collega il repository a Codex Cloud e prepara un ambiente riutilizzabile per i task. `AGENTS.md` e `.agents/skills/` forniscono il contesto condiviso.
- **Google Antigravity:** crea un progetto Remote Agents, collega il repository GitHub e usa `.agents/environment.json` quando il progetto ha uno stack da installare. Regole e skill condivise si caricano dal repository.
- **Google AI Studio Build:** importa o collega il repository da GitHub. Dopo aver esaminato le modifiche, usa il pulsante GitHub nel pannello per il commit e il push; sincronizza gli aggiornamenti GitHub prima di riprendere il lavoro. Se il pannello non carica automaticamente `GEMINI.md`, copia il prompt da [docs/START-HERE.md](docs/START-HERE.md).

La disponibilità delle sessioni cloud, delle connessioni e delle funzioni GitHub dipende dal piano e dalle autorizzazioni configurate in ciascun account.

## Principi condivisi

- GitHub contiene codice, brief, decisioni e handoff; lo stato delle chat resta nei rispettivi strumenti.
- Un solo agente alla volta modifica lo stesso task. Prima del passaggio, sincronizza il branch o la pull request.
- L'agente mostra il piano e l'avanzamento nel proprio strumento; un handoff sintetico in GitHub permette agli altri di continuare.
- Nessuna credenziale entra nei file del progetto. Configura i segreti nei servizi che ne hanno bisogno.
- `main` riceve lavoro revisionato, tramite pull request quando il provider lo supporta.

## Da personalizzare

Il primo agente dovrebbe sostituire i placeholder, adattare verifiche e ambiente allo stack scelto, aggiornare i modelli al dominio e rimuovere i profili non necessari. Non aggiungere una dipendenza o una piattaforma solo perché compare in questo template.

