# Profilo web con Vercel

Profilo opzionale per applicazioni web deployabili su Vercel. Il profilo descrive il collegamento al provider; non impone framework o dipendenze.

## Attivazione

1. Conferma nel brief che il progetto è un'applicazione web adatta a Vercel.
2. Scegli e configura lo stack nel repository. Definisci i comandi effettivi di installazione, sviluppo e build.
3. Copia [`.agents/environment.json.example`](.agents/environment.json.example) nella cartella `.agents/` alla radice del progetto e adatta i comandi allo stack.
4. Segui [vercel-setup.md](vercel-setup.md) per collegare il repository e verificare anteprima e produzione.
5. Includi il profilo solo se serve; rimuovilo dai progetti che usano un altro hosting o non hanno una UI web.

Non aggiungere qui URL di progetti privati, nomi di dominio personali, chiavi o valori segreti.
