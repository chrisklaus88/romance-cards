// Pronunciation guide data. Sounds are described with English approximations.
// Rows: [spelling, how it sounds, example word]. Alphabet rows: [letter, letter name, sound, example].
// Portuguese is Brazilian pronunciation; European differences are noted.
window.RC_PRON = {
  es: {
    intro: 'Spanish is very regular: once you know the rules, every word is pronounced as written. Vowels are short and pure — never glide into “ay-ee” or “oh-oo”.',
    alphabet: [
      ['A a', 'a', '“ah” as in father', 'casa'],
      ['B b', 'be', 'b; softer between vowels (lips barely touch)', 'bebé'],
      ['C c', 'ce', 'k before a/o/u · before e/i: “th” (Spain) or “s” (Latin America)', 'cielo'],
      ['D d', 'de', 'd; between vowels a soft “th” as in this', 'dedo'],
      ['E e', 'e', '“e” as in bet', 'mesa'],
      ['F f', 'efe', 'f', 'foto'],
      ['G g', 'ge', 'hard g before a/o/u · before e/i: throaty h (Scottish loch)', 'gente'],
      ['H h', 'hache', 'always silent', 'hola'],
      ['I i', 'i', '“ee” as in see', 'sí'],
      ['J j', 'jota', 'throaty h, as in Scottish loch', 'jamón'],
      ['K k', 'ka', 'k (loanwords)', 'kilo'],
      ['L l', 'ele', 'clear l', 'luna'],
      ['M m', 'eme', 'm', 'madre'],
      ['N n', 'ene', 'n', 'noche'],
      ['Ñ ñ', 'eñe', '“ny” as in canyon', 'año'],
      ['O o', 'o', 'pure “o”, no “oo” glide', 'ojo'],
      ['P p', 'pe', 'p, without a puff of air', 'padre'],
      ['Q q', 'cu', 'only in “qu” = k', 'queso'],
      ['R r', 'erre', 'single tap (like tt in American “butter”); rolled at the start of a word', 'pero'],
      ['S s', 'ese', 's (never z)', 'sol'],
      ['T t', 'te', 't, tongue against the teeth, no puff of air', 'taza'],
      ['U u', 'u', '“oo” as in food', 'uno'],
      ['V v', 'uve', 'same as b', 'vino'],
      ['W w', 'uve doble', 'w (loanwords)', 'wifi'],
      ['X x', 'equis', '“ks”; in some names a throaty h', 'taxi'],
      ['Y y', 'ye', '“y” as in yes; alone (“and”) = “ee”', 'yo'],
      ['Z z', 'zeta', '“th” (Spain) or “s” (Latin America)', 'zapato']
    ],
    groups: [
      { title: 'Letter combinations', rows: [
        ['ch', '“ch” as in church', 'chico'],
        ['ll', '“y” as in yes (Argentina: “sh”)', 'llave'],
        ['rr', 'strongly rolled r', 'perro'],
        ['qu', 'k (the u is silent)', 'queso'],
        ['gu + e/i', 'hard g (the u is silent)', 'guitarra'],
        ['gü', '“gw”', 'pingüino'],
        ['ue', '“weh”', 'bueno'],
        ['ie', '“yeh”', 'tiempo']
      ] },
      { title: 'Common endings', rows: [
        ['-ción', '“SYOHN” (Spain: “THYOHN”) — like English -tion', 'estación'],
        ['-dad', '“DAHD”, final d very soft — like English -ty', 'ciudad'],
        ['-mente', '“MEN-teh” — like English -ly', 'rápidamente'],
        ['-ito / -ita', '“EE-toh / EE-tah” — makes things small or cute', 'perrito'],
        ['-ar / -er / -ir', 'verb infinitives, tapped r', 'hablar'],
        ['-oso / -osa', '“OH-soh” — like English -ous', 'famoso']
      ] }
    ],
    tips: [
      'Stress: words ending in a vowel, n or s stress the second-to-last syllable (CA-sa, HA-blan); all others stress the last (ha-BLAR, ciu-DAD).',
      'A written accent (á é í ó ú) overrides the rule and marks the stressed syllable: ca-FÉ, ÁR-bol.',
      'Accents can change meaning: si (if) / sí (yes), el (the) / él (he), tu (your) / tú (you).',
      '¿ and ¡ open every question and exclamation.'
    ]
  },

  it: {
    intro: 'Italian is spelled almost exactly as it sounds. Every vowel is pronounced, including final ones, and double consonants are held longer.',
    alphabet: [
      ['A a', 'a', '“ah” as in father', 'casa'],
      ['B b', 'bi', 'b', 'bene'],
      ['C c', 'ci', 'k before a/o/u/h · “ch” (church) before e/i', 'cena'],
      ['D d', 'di', 'd, tongue against the teeth', 'dove'],
      ['E e', 'e', 'open “e” as in bet, or closed “ay” (without the glide)', 'bene'],
      ['F f', 'effe', 'f', 'fare'],
      ['G g', 'gi', 'hard g before a/o/u/h · “j” (jet) before e/i', 'gelato'],
      ['H h', 'acca', 'always silent; makes c and g hard', 'ho'],
      ['I i', 'i', '“ee” as in see', 'vino'],
      ['L l', 'elle', 'clear l', 'luna'],
      ['M m', 'emme', 'm', 'madre'],
      ['N n', 'enne', 'n', 'notte'],
      ['O o', 'o', 'open “aw” or closed “oh” (no glide)', 'sole'],
      ['P p', 'pi', 'p, without a puff of air', 'pane'],
      ['Q q', 'cu', 'always “qu” = “kw”', 'quando'],
      ['R r', 'erre', 'tapped or rolled with the tongue tip', 'Roma'],
      ['S s', 'esse', 's; often “z” between vowels', 'casa'],
      ['T t', 'ti', 't, tongue against the teeth, no puff of air', 'tutto'],
      ['U u', 'u', '“oo” as in food', 'uno'],
      ['V v', 'vu', 'v', 'vino'],
      ['Z z', 'zeta', '“ts” (pizza) or “dz” (zero)', 'pizza'],
      ['J K W X Y', 'i lunga, cappa, doppia vu, ics, ipsilon', 'only in foreign words', 'weekend']
    ],
    groups: [
      { title: 'Letter combinations', rows: [
        ['ch', 'k', 'chiesa'],
        ['gh', 'hard g', 'spaghetti'],
        ['ci / ce', '“ch” as in church (the i is often silent: cia = “cha”)', 'ciao'],
        ['gi / ge', '“j” as in jet (gio = “joh”)', 'giorno'],
        ['sc + e/i', '“sh” as in ship', 'scena'],
        ['sc + a/o/u, sch', '“sk”', 'scuola'],
        ['gn', '“ny” as in canyon', 'gnocchi'],
        ['gli', '“ly”, like the lli in million', 'figlio'],
        ['double consonants', 'held longer — changes meaning: pala (shovel) / palla (ball)', 'palla']
      ] },
      { title: 'Common endings', rows: [
        ['-zione', '“TSYOH-neh” — like English -tion', 'stazione'],
        ['-tà', '“TAH”, stressed — like English -ty', 'città'],
        ['-mente', '“MEN-teh” — like English -ly', 'veramente'],
        ['-ino / -ina', '“EE-noh / EE-nah” — makes things small', 'gattino'],
        ['-are / -ere / -ire', 'verb infinitives', 'parlare'],
        ['-issimo', '“EES-see-moh” — very / extremely', 'bellissimo']
      ] }
    ],
    tips: [
      'Stress usually falls on the second-to-last syllable: a-MI-co, MAN-gia.',
      'A written accent on the last vowel marks final stress: cit-TÀ, per-CHÉ, caf-FÈ.',
      'è (is) is open like “bet”; é in perché is closed like “ay”.',
      'Never swallow the final vowel: grazie is “GRAH-tsyeh”, not “graht-see”.'
    ]
  },

  fr: {
    intro: 'French spelling has many silent letters, but it follows rules: most final consonants are silent, and vowel combinations make single sounds.',
    alphabet: [
      ['A a', 'a', '“ah”', 'ami'],
      ['B b', 'bé', 'b', 'bon'],
      ['C c', 'cé', 'k before a/o/u · s before e/i/y', 'ciel'],
      ['Ç ç', 'c cédille', 'always s', 'ça'],
      ['D d', 'dé', 'd; silent at the end of a word', 'dans'],
      ['E e', 'e', '“uh” (as in the); often silent at the end of a word', 'le'],
      ['É é', 'e accent aigu', '“ay” (no glide)', 'été'],
      ['È ê', 'e accent grave / circonflexe', '“e” as in bet', 'mère'],
      ['F f', 'effe', 'f', 'femme'],
      ['G g', 'gé', 'hard g before a/o/u · “zh” (measure) before e/i/y', 'rouge'],
      ['H h', 'ache', 'always silent', 'homme'],
      ['I i', 'i', '“ee” as in see', 'lit'],
      ['J j', 'ji', '“zh” as in measure', 'je'],
      ['K k', 'ka', 'k (loanwords)', 'kilo'],
      ['L l', 'elle', 'clear l', 'lune'],
      ['M m', 'emme', 'm (nasalizes the vowel before it — see below)', 'mer'],
      ['N n', 'enne', 'n (nasalizes the vowel before it — see below)', 'non'],
      ['O o', 'o', '“oh”, or “aw” before a pronounced consonant', 'mot'],
      ['P p', 'pé', 'p; usually silent at the end', 'pain'],
      ['Q q', 'ku', '“qu” = k (no w sound)', 'qui'],
      ['R r', 'erre', 'gargled in the back of the throat', 'rouge'],
      ['S s', 'esse', 's; z between vowels; silent at the end', 'maison'],
      ['T t', 'té', 't; silent at the end', 'table'],
      ['U u', 'u', '“ee” with rounded lips — no English equivalent (different from ou)', 'tu'],
      ['V v', 'vé', 'v', 'vin'],
      ['W w', 'double vé', 'v or w (loanwords)', 'week-end'],
      ['X x', 'iks', '“ks” or “gz”; silent at the end', 'taxi'],
      ['Y y', 'i grec', '“ee”', 'stylo'],
      ['Z z', 'zède', 'z; silent in the ending -ez', 'zéro']
    ],
    groups: [
      { title: 'Vowel combinations', rows: [
        ['ou', '“oo” as in food', 'vous'],
        ['oi', '“wa”', 'moi'],
        ['au / eau', '“oh”', 'eau'],
        ['ai / ei', '“e” as in bet', 'lait'],
        ['eu / œu', '“uh” with rounded lips', 'deux'],
        ['ui', '“wee”', 'huit']
      ] },
      { title: 'Nasal vowels (don’t pronounce the n/m)', rows: [
        ['an / en / am / em', 'nasal “ahn”', 'enfant'],
        ['in / ain / ein / im', 'nasal “an” (as in bank, without the k)', 'pain'],
        ['on / om', 'nasal “ohn”', 'bon'],
        ['un', 'nasal, today usually same as in', 'un'],
        ['vowel + nn / mm / n + vowel', 'not nasal: bonne, ami', 'bonne']
      ] },
      { title: 'Consonant combinations', rows: [
        ['ch', '“sh” as in ship', 'chat'],
        ['gn', '“ny” as in canyon', 'montagne'],
        ['ill (after a vowel), -ille', '“y” as in yes (exceptions: ville, mille)', 'fille'],
        ['th', 't', 'thé'],
        ['ph', 'f', 'photo'],
        ['qu', 'k', 'quatre']
      ] },
      { title: 'Common endings', rows: [
        ['-tion', '“SYOHN” (nasal)', 'nation'],
        ['-er (verbs) / -ez / -é', '“ay”', 'parler'],
        ['-ent (verb, “they”)', 'silent: ils parlent = “eel parl”', 'parlent'],
        ['-eux / -euse', '“UH” / “UHZ” with rounded lips', 'heureux'],
        ['-eau', '“OH”', 'gâteau'],
        ['-ment', '“MAHN” (nasal) — like English -ly', 'vraiment']
      ] }
    ],
    tips: [
      'Final consonants are usually silent, except often C, R, F, L (think “CaReFuL”): sac, mer, neuf, sel. But -er on verbs is “ay”.',
      'Liaison: a silent final consonant is pronounced when the next word starts with a vowel: les amis = “lay-zah-MEE”.',
      'Stress is light and even, with a slight rise on the last syllable of a phrase.',
      'Accents: é = “ay”; è/ê = “e” as in bet; â î ô û barely change the sound; ë/ï mean “pronounce separately” (Noël).'
    ]
  },

  pt: {
    intro: 'This guide is for Brazilian Portuguese. Nasal vowels and the reduction of unstressed final vowels are the key sounds to master.',
    alphabet: [
      ['A a', 'á', '“ah”; nasal before m/n + consonant', 'casa'],
      ['B b', 'bê', 'b', 'bom'],
      ['C c', 'cê', 'k before a/o/u · s before e/i', 'cidade'],
      ['Ç ç', 'cê-cedilha', 'always s', 'maçã'],
      ['D d', 'dê', 'd · before i (and final unstressed e): “j” as in jeans', 'dia'],
      ['E e', 'ê', '“eh” or “ay”; unstressed at the end of a word: “ee”', 'leite'],
      ['F f', 'efe', 'f', 'festa'],
      ['G g', 'gê', 'hard g before a/o/u · “zh” (measure) before e/i', 'gente'],
      ['H h', 'agá', 'always silent at the start of a word', 'hoje'],
      ['I i', 'i', '“ee” as in see', 'vida'],
      ['J j', 'jota', '“zh” as in measure', 'já'],
      ['K k', 'cá', 'k (loanwords)', 'kiwi'],
      ['L l', 'ele', 'l · at the end of a syllable it becomes “w”', 'Brasil'],
      ['M m', 'eme', 'm · at the end of a word it nasalizes the vowel (lips don’t close)', 'sim'],
      ['N n', 'ene', 'n · after a vowel, before a consonant: nasalizes the vowel', 'mundo'],
      ['O o', 'ó', '“oh” or “aw”; unstressed at the end of a word: “oo”', 'novo'],
      ['P p', 'pê', 'p', 'pão'],
      ['Q q', 'quê', '“qu” = k (quero) or “kw” (quando)', 'quando'],
      ['R r', 'erre', 'between vowels: a quick tap · at the start of a word: an English “h”', 'rua'],
      ['S s', 'esse', 's; z between vowels (in Rio, “sh” at the end of a syllable)', 'casa'],
      ['T t', 'tê', 't · before i (and final unstressed e): “ch” as in church', 'tia'],
      ['U u', 'u', '“oo” as in food', 'uva'],
      ['V v', 'vê', 'v', 'vinho'],
      ['W w', 'dáblio', 'w or v (loanwords)', 'web'],
      ['X x', 'xis', 'usually “sh”; also ks, s or z', 'xícara'],
      ['Y y', 'ípsilon', '“ee” (loanwords)', 'yoga'],
      ['Z z', 'zê', 'z; at the end of a word: s', 'zero']
    ],
    groups: [
      { title: 'Letter combinations', rows: [
        ['ch', '“sh” as in ship', 'chave'],
        ['lh', '“ly”, like the lli in million', 'filho'],
        ['nh', '“ny” as in canyon', 'vinho'],
        ['rr', 'English “h” (Brazil)', 'carro'],
        ['qu / gu + e/i', 'k / hard g (the u is usually silent)', 'queijo'],
        ['ou', '“oh”', 'outro']
      ] },
      { title: 'Nasal sounds', rows: [
        ['ã / ão', 'nasal “ah” / nasal “ow”', 'não'],
        ['õe', 'nasal “oy”', 'põe'],
        ['ãe', 'nasal “eye”', 'mãe'],
        ['-em / -ens', 'nasal “ayn”: bem sounds like “bayn” said through the nose', 'bem'],
        ['-im / -om / -um', 'nasal “ee” / “oh” / “oo”', 'bom']
      ] },
      { title: 'Common endings', rows: [
        ['-ção / -ções', '“SÃWN” / “SÕYS” (nasal) — like English -tion', 'estação'],
        ['-dade', '“DAH-jee” — like English -ty', 'cidade'],
        ['-mente', '“MEN-chee” — like English -ly', 'realmente'],
        ['-inho / -inha', '“EEN-yoo / EEN-yah” — makes things small or cute', 'cafezinho'],
        ['-ar / -er / -ir', 'verb infinitives; the final r is a soft “h” or dropped', 'falar'],
        ['-te / -de (unstressed)', '“chee” / “jee”', 'noite']
      ] }
    ],
    tips: [
      'Stress: words ending in a, e, o (+s), em or ens stress the second-to-last syllable (CA-sa, FA-lam); others stress the last (fa-LAR, Bra-SIL).',
      'Accents mark stress and quality: á é ó are open (café = “ka-FEH”), â ê ô are closed (você = “vo-SAY”), ~ is nasal.',
      'Unstressed final o sounds like “oo” and e like “ee”: obrigado = “o-bree-GAH-doo”, leite = “LAY-chee”.',
      'Portugal: t/d stay hard before i, initial r is gargled, unstressed vowels are swallowed, and final s is “sh”.'
    ]
  }
};
