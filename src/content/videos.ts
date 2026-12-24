import type { LangCode } from "@/core/languages";

export interface Video {
  /** File name in public/videos, without the ending. */
  id: string;
  title: string;
  /** The language taught, if there is just one. */
  lang?: LangCode;
  /** Everything the video shows: word, its language, what it says. */
  words: readonly (readonly [string, LangCode, string])[];
  note?: string;
}

/** Short videos made for Vorbelo. Their text is in Romanian, so only the Romanian site shows them. */
export const VIDEOS: readonly Video[] = [
  { id: "numara-pana-la-3", title: "Numără până la 3 în 5 limbi", words: [["uno, dos, tres", "es", "spaniolă"], ["eins, zwei, drei", "de", "germană"], ["bir, iki, üç", "tr", "turcă"], ["un, deux, trois", "fr", "franceză"], ["ichi, ni, san", "ja", "japoneză"]] },
  { id: "cocosul", title: "Cum cântă cocoșul în alte limbi?", words: [["Cucurigu!", "ro", "română"], ["Cocorico !", "fr", "franceză"], ["Kikeriki!", "de", "germană"], ["¡Quiquiriquí!", "es", "spaniolă"], ["Cock-a-doodle-doo!", "en", "engleză"]] },
  { id: "ras", title: "Cum se râde pe internet în alte limbi?", words: [["jajaja", "es", "spaniolă; „j” se citește ca „h”"], ["mdr", "fr", "franceză; „mort de rire”, adică mort de râs"], ["ㅋㅋㅋ", "ko", "coreeană; sună ca „k-k-k”"], ["www", "ja", "japoneză; de la „warau”, a râde"], ["kkkkk", "pt", "portugheza din Brazilia; ca „hahaha” la noi"]] },
  { id: "ghiceste-limba-3", title: "Ghicește limba!", note: "Toate înseamnă „apă”.", words: [["Água", "pt", "portugheză"], ["Woda", "pl", "poloneză"], ["Su", "tr", "turcă"], ["물", "ko", "coreeană"]] },
  { id: "ceai", title: "Cum spui „ceai” în 8 limbi?", note: "Unii spun ca noi, alții nu. Ambele nume vin din China.", words: [["ceai", "ro", "română"], ["çay", "tr", "turcă"], ["чай", "ru", "rusă"], ["chá", "pt", "portugheză"], ["tea", "en", "engleză"], ["Tee", "de", "germană"], ["té", "es", "spaniolă"], ["thé", "fr", "franceză"]] },
  { id: "greu-de-tradus", title: "4 cuvinte greu de tradus în română", words: [["Feierabend", "de", "germană; timpul liber de după muncă"], ["sobremesa", "es", "spaniolă; statul la povești după masă"], ["gezellig", "nl", "olandeză; plăcut și cald, cu oameni dragi"], ["木漏れ日", "ja", "japoneză, „komorebi”; soarele care trece printre frunze"]] },
  { id: "pacaleli-engleza", title: "4 cuvinte englezești care te păcălesc", lang: "en", words: [["library", "en", "bibliotecă, nu „librărie”"], ["actually", "en", "de fapt, nu „actual”"], ["sensible", "en", "rezonabil, nu „sensibil”"], ["eventually", "en", "până la urmă, nu „eventual”"]] },
  { id: "pacaleli-italiana", title: "4 cuvinte italiene care te păcălesc", lang: "it", words: [["carta", "it", "hârtie, nu „carte”"], ["salire", "it", "a urca, nu „a sări”"], ["morbido", "it", "moale, nu „morbid”"], ["cercare", "it", "a căuta, nu „a cerceta”"]] },
  { id: "cuvinte-germane", title: "Germana lipește cuvintele", lang: "de", words: [["Handschuh", "de", "mănușă, adică „pantof de mână”"], ["Krankenhaus", "de", "spital, adică „casa bolnavilor”"], ["Kühlschrank", "de", "frigider, adică „dulap de răcit”"], ["Staubsauger", "de", "aspirator, adică „sugător de praf”"]] },
  { id: "franceza", title: "Franceza scrie mult și citește puțin", lang: "fr", words: [["eau", "fr", "apă, se citește cam „o”"], ["beaucoup", "fr", "mult, se citește cam „bocu”"], ["oiseau", "fr", "pasăre, se citește cam „uazo”"], ["Bordeaux", "fr", "orașul, se citește cam „bordo”"]] },
  { id: "franta", title: "5 expresii pentru prima zi în Franța", lang: "fr", words: [["Bonjour", "fr", "Bună ziua"], ["Merci", "fr", "Mulțumesc"], ["Excusez-moi", "fr", "Scuzați-mă"], ["Où est la gare ?", "fr", "Unde este gara?"], ["Combien ça coûte ?", "fr", "Cât costă?"]] },
  { id: "la-multi-ani", title: "„An Nou fericit” în 6 limbi", words: [["¡Feliz Año Nuevo!", "es", "spaniolă"], ["Buon anno!", "it", "italiană"], ["Bonne année !", "fr", "franceză"], ["Frohes neues Jahr!", "de", "germană"], ["Happy New Year!", "en", "engleză"], ["Szczęśliwego Nowego Roku!", "pl", "poloneză"]] },
];
