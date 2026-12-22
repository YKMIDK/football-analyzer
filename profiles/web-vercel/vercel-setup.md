# Collegare GitHub a Vercel

Usa queste istruzioni solo per un'applicazione web che ha build e anteprima funzionanti.

1. Accedi al team o account Vercel che deve possedere il deployment.
2. Importa il repository GitHub del progetto e verifica proprietario, repository e branch.
3. Imposta framework, cartella radice (se monorepo), comandi di build e directory di output in base al progetto reale.
4. Aggiungi le variabili d'ambiente richieste in Vercel per i rispettivi ambienti. Non committare i valori nel repository.
5. Verifica una preview da un branch o da una pull request senza modificare il branch di produzione.
6. Controlla in Vercel quale branch pubblica in produzione. Avvisa il proprietario che merge o push su quel branch possono aggiornare il sito pubblico.
7. Dopo l'autorizzazione al rilascio, controlla il deployment, il commit di origine, l'URL e il flusso principale dell'app.

Le anteprime e i deployment dipendono da account, permessi, framework, limiti del piano e impostazioni del progetto Vercel. Segui la skill `vercel-github-deploy` per la revisione e la verifica.
