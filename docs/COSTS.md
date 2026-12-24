# Costuri

Prețuri fără TVA, verificate în decembrie 2026. Niciun serviciu nu este conectat, deci costul de acum este zero.

## Prețuri confirmate

| Serviciu | Preț | Sursă |
|---|---|---|
| Claude Opus 5.6 | 4 USD intrare, 20 USD ieșire, la 1 milion de tokeni | [prețuri Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) |
| Azure, voce neurală | 15 USD la 1 milion de caractere (`westeurope`) | [Azure Retail Prices API](https://prices.azure.com/api/retail/prices) |
| Azure, recunoaștere în timp real | 1 USD pe oră; funcții suplimentare 0,30 USD pe oră | aceeași |
| Azure, nivel gratuit F0 | 0,5 milioane de caractere neurale și 5 ore de recunoaștere pe lună | [prețuri Azure Speech](https://azure.microsoft.com/pricing/details/speech/) |
| Buy Me a Coffee | 5% plus procesarea plăților | [comisioane](https://help.buymeacoffee.com/en/articles/8105744) |
| PayPal | donații interne: 3,4% + 0,35 EUR; din afara SEE se adaugă 1,29–1,99% | [comisioane](https://www.paypal.com/ro/webapps/mpp/merchant-fees) |

## Estimări

Calculate din dimensiunile din cod, nemăsurate cu trafic real.

| Utilizare | Presupunere | Cost estimat |
|---|---|---|
| Un mesaj AI | 2.000 de tokeni la intrare, 400 la ieșire | 0,016 USD |
| Bugetul AI implicit, 50 USD pe lună | la costul de mai sus | circa 3.100 de mesaje |
| O încercare de pronunție de 4 secunde | cel mult 1,30 USD pe oră | 0,0015 USD |
| Audio pentru toate lecțiile, 15 limbi, normal și lent | 64 de expresii, circa 15 caractere fiecare | 0,45 USD la fiecare generare completă |
| 1.000 de persoane active pe lună | câte 10 mesaje AI și 20 de încercări vocale | 160 USD AI și 30 USD voce |

Ultimul rând depășește bugetul implicit: AI s-ar opri când ajunge la 50 USD.

## Neconfirmate

| Element | Stare |
|---|---|
| Găzduire, PostgreSQL, copii de siguranță | [OWNER ACTION REQUIRED: cereți oferte]; de regulă, zeci de euro pe lună la început |
| Domeniu | [OWNER ACTION REQUIRED] |
| E-mail tranzacțional | verificați nivelul gratuit la Resend |
| Avocat, contabil, profesori nativi | [OWNER ACTION REQUIRED: cereți oferte]; probabil cel mai mare cost înainte de lansare |

## Protecții împotriva costurilor neașteptate

- buget AI lunar cu oprire (`AI_MONTHLY_BUDGET_USD`);
- 60 de mesaje AI și 300 de cereri vocale pe zi pentru fiecare adresă, configurabile;
- răspuns de cel mult 4.096 de tokeni, înregistrare de cel mult 20 de secunde;
- audio-ul lecțiilor este păstrat în cache.

Vocea nu are un buget lunar în aplicație. **OWNER ACTION REQUIRED:** setați limite și alerte în Azure și în consola Anthropic.

## Gemini gratuit, numai pentru teste locale

`AI_PROVIDER=gemini` cu `GEMINI_API_KEY` folosește `gemini-3.5-flash-lite`. Pe 23 decembrie 2026, cu o cheie gratuită, a răspuns în 1–4 secunde, iar `gemini-3.8-flash` în 27–41 de secunde. Aplicația îl refuză în producție, din două motive aflate în [condițiile Google](https://aistudio.google.com/docs/terms), verificate în decembrie 2026:

- pentru aplicații oferite persoanelor din SEE, Elveția sau Regatul Unit sunt permise numai serviciile plătite;
- utilizatorii trebuie să aibă cel puțin 18 ani, iar Vorbelo AI este deschis de la 16 ani.

Bugetul lunar folosește prețul plătit al modelului mai mare, `gemini-3.8-flash` (1,50 și 7,50 USD), ca estimare prudentă, deci numără și mesajele gratuite.

## Un model mai ieftin

Modelul implicit este cel mai capabil din familia Opus. Claude Sonnet 5.6 costă jumătate (2 și 10 USD). Schimbați `AI_MODEL`, `AI_PRICE_INPUT` și `AI_PRICE_OUTPUT` împreună, după compararea calității pe întrebări reale în fiecare limbă.
