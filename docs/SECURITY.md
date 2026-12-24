# Securitate

## Măsuri existente

| Risc | Măsură |
|---|---|
| Chei expuse | citite numai pe server; modulele de server nu pot fi importate în browser |
| Furt de parole | scrypt cu sare; parole de cel puțin 12 caractere; cele ușor de ghicit sunt refuzate |
| Furt de sesiune | jeton aleatoriu, stocat ca hash; cookie HttpOnly, SameSite=Lax, `__Host-` pe HTTPS |
| Ghicirea parolelor | limite pe adresă IP și pe e-mail; același timp de răspuns pentru conturi inexistente |
| Aflarea conturilor | resetarea răspunde la fel pentru orice adresă. Crearea contului spune totuși dacă adresa este folosită |
| Cereri din alte site-uri | verificarea `Origin` la orice scriere |
| Cod injectat | CSP cu nonce, răspunsurile AI afișate ca text |
| SQL injectat | interogări parametrizate |
| Date în jurnale | numai tipul erorii, niciodată conținutul cererii |
| Abuz de costuri | limite, buget, dimensiuni maxime |
| Microfon | permisiune numai la apăsare; camera și localizarea sunt interzise prin antet |

## Configurare obligatorie în producție

- `APP_URL` cu https, `DATABASE_URL` cu TLS, `RATE_LIMIT_SECRET` aleatoriu de cel puțin 32 de caractere
- `TRUSTED_PROXY_HOPS` egal cu numărul real de proxy-uri; altfel, limitele pot fi ocolite sau se aplică tuturor împreună
- `CRON_SECRET` și apelul zilnic de curățare
- chei separate pentru test și producție, cu limite de cheltuieli la furnizor
- `ALLOW_EMBEDDED_DB` lipsă

## Riscuri rămase

- Adresa de e-mail nu este confirmată la crearea contului.
- Nu există autentificare în doi pași.
- Nu s-a făcut un test de penetrare independent.
- Service workerul păstrează paginile vizitatorilor pe dispozitiv; pe un calculator comun, ele arată ce cursuri au fost deschise.

## Vulnerabilități raportate

1. Mesajul sosește la adresa de contact [OWNER ACTION REQUIRED]. Confirmați în două zile lucrătoare.
2. Reproduceți și stabiliți nivelul după documentul intern 12.
3. Obiective de reparare: critic în 24 de ore, ridicat în 7 zile, mediu în 30 de zile.
4. Adăugați un test care eșuează fără reparație, publicați, anunțați persoana care a raportat.
5. Dacă au fost accesate date personale, urmați documentul intern 3.

Lunar: `npm audit`, actualizarea pachetelor, rularea tuturor testelor.
