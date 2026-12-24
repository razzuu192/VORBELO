# Arhitectură

## Structură

| Dosar | Rol |
|---|---|
| `src/core` | limbi, lecții, exerciții, progres, audio WAV; TypeScript simplu, fără React sau Next.js |
| `src/client` | componente React, stocare locală, motorul vocal din browser |
| `src/server` | bază de date, autentificare, limite, furnizori AI, voce și e-mail |
| `src/app` | pagini și rute API |
| `messages` | textele interfeței, câte un fișier pentru fiecare limbă |
| `src/content/legal` | documente legale publice |
| `migrations` | schema SQL |

## De ce aceste tehnologii

| Alegere | Motiv |
|---|---|
| Next.js, React, TypeScript | pagini redate pe server, API și interfață într-un singur proiect, tipuri comune |
| next-intl | limba este în adresă, pluraluri corecte, detectare după limba browserului, nu după țară |
| PostgreSQL cu Drizzle | bază standard, ușor de mutat între furnizori; PGlite oferă același SQL local |
| Autentificare proprie, mică | nu trimite date unui terț; jetoane aleatorii, scrypt, cookie HttpOnly |
| CSS cu variabile | temă luminoasă și întunecată, direcție RTL, fără bibliotecă de interfață |
| REST direct către Azure | evită un SDK mare pentru trei apeluri |

## Decizii importante

- **Progresul este local mai întâi.** Aplicația funcționează fără cont. Sincronizarea unește două stări fără pierderi (`src/core/progress.ts`).
- **Bănuții și boosturile sunt contoare care doar cresc**, separat pe dispozitiv (`src/core/rewards.ts`), ca sincronizarea să nu le dubleze. Sunt ținute pe dispozitivul utilizatorului, deci pot fi modificate de acesta; nu le legați de nimic cu valoare reală sau de un clasament.
- **Interfața afișează doar ce există.** Serverul calculează capacitățile din configurare (`src/server/capabilities.ts`).
- **AI interschimbabil.** Implementați `AiProvider` din `src/server/ai/types.ts` și adăugați-l în `getAi()`.
- **Voce interschimbabilă.** Implementați `VoiceProvider` din `src/server/voice/types.ts`. Lecțiile apelează numai `voice-engine.ts`.
- **Nicio conversație sau înregistrare nu este salvată.**
- **Offline:** service workerul păstrează fișierele statice și paginile vizitate de vizitatori fără cont, niciodată API-ul, contul sau setările.

## Adăugarea unei limbi

Adăugați codul în `src/core/languages.ts`, expresiile în `src/core/content/phrases`, notele și fișierul din `messages`. Testele semnalează orice cheie, variabilă sau plural lipsă.

## Aplicații mobile, mai târziu

`src/core` se poate folosi direct în React Native. API-ul folosește JSON, deci poate fi apelat și de o aplicație. Trebuie adăugate: autentificare cu jeton în antet în loc de cookie, o regulă pentru cererile fără `Origin` și un motor vocal nativ. Acestea nu există încă.

## Limite cunoscute

- Limita AI verifică bugetul înaintea fiecărui răspuns; mai multe răspunsuri simultane îl pot depăși puțin.
- Memoria pentru clipurile audio este separată pentru fiecare proces; puneți un CDN în față.
- Baza încorporată este numai pentru dezvoltare și teste, cu un singur proces.
