// 90 questions: 30 per difficulty level, same six categories, tiers and sips.
// Answers were checked in late December 2026 and January 2027.
// Ringgit Rollercoaster prices are approximate; the fake headlines are made up.

export type Question = [question: string, answer: string, note: string];
export interface Category { t: string; s: string; q: Question[] }

export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_NAMES: Record<Level, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const isLevel = (x: unknown): x is Level => typeof x === "string" && (LEVELS as readonly string[]).includes(x);

export const POINTS = [200, 400, 600, 800, 1000] as const;
export const SIPS = [1, 2, 2, 3, 3] as const;

export const QUESTIONS: Record<Level, Category[]> = {
 "easy": [
  {
   "t": "Teh Tarik Theory",
   "s": "Mamak knowledge, boss. No kurang manis answers.",
   "q": [
    [
     "Roti canai usually comes with what on the side?",
     "Dhal and curry",
     "Dip it, don't drown it. Okay, drown it a bit."
    ],
    [
     "You order “teh ais”. What's different from plain teh?",
     "It's iced",
     "Ais means ice. The bigger the glass, the better the value."
    ],
    [
     "You ask for your drink “kosong”. What are you telling the mamak?",
     "No sugar",
     "Kosong means empty or plain."
    ],
    [
     "Maggi goreng is fried what?",
     "Instant noodles",
     "Maggi noodles fried with egg, veg and chilli. A mamak icon."
    ],
    [
     "Bright pink “sirap bandung” is made of what?",
     "Rose syrup and milk",
     "Usually evaporated or condensed milk, served with lots of ice."
    ]
   ]
  },
  {
   "t": "Scam or Legit?",
   "s": "Real headline or WhatsApp uncle forward? Say scam or legit.",
   "q": [
    [
     "“Malaysia gained independence on 31 August 1957.”",
     "Legit",
     "Merdeka! The Federation of Malaya became independent that day."
    ],
    [
     "“Government makes durian the official payment method at all pasar malam.”",
     "Scam",
     "Made up for this game. Keep your e-wallet ready."
    ],
    [
     "“Malaysia's national flower is the hibiscus, the bunga raya.”",
     "Legit",
     "It's on the back of the ringgit coins too."
    ],
    [
     "“Putrajaya renames Monday to ‘Isnin Lagi’ to fight Monday blues.”",
     "Scam",
     "Made up. Monday is still Monday, sadly."
    ],
    [
     "“The Petronas Twin Towers are joined by a skybridge between the two towers.”",
     "Legit",
     "The skybridge links the towers on the 41st and 42nd floors."
    ]
   ]
  },
  {
   "t": "Jalan Sesak",
   "s": "Geography for people stuck in jam on the Federal Highway.",
   "q": [
    [
     "What's the capital city of Malaysia?",
     "Kuala Lumpur",
     "Putrajaya is the government's home, but KL is the capital."
    ],
    [
     "What's the capital of Penang?",
     "George Town",
     "A UNESCO World Heritage city, famous for street food and murals."
    ],
    [
     "Kota Kinabalu is the capital of which state?",
     "Sabah",
     "Gateway to the mountain of the same name."
    ],
    [
     "What's Malaysia's tallest mountain?",
     "Mount Kinabalu",
     "About 4,095 metres, in Sabah."
    ],
    [
     "How many states does Malaysia have?",
     "13",
     "Plus three federal territories: Kuala Lumpur, Putrajaya and Labuan."
    ]
   ]
  },
  {
   "t": "Ringgit Rollercoaster",
   "s": "Year 2000 prices. Cue the ‘last time ah…’ stories. Closest guess wins.",
   "q": [
    [
     "How many sen make one ringgit?",
     "100",
     "Old timers still say “one dollar” for a ringgit."
    ],
    [
     "Whose portrait is on the front of every Malaysian banknote?",
     "Tuanku Abdul Rahman",
     "Malaysia's first Yang di-Pertuan Agong."
    ],
    [
     "What's the biggest ringgit note you'd see in everyday use?",
     "RM100",
     "There was a special RM600 commemorative note in 2017, but nobody pays for teh with it."
    ],
    [
     "Why does your bill get rounded to the nearest 5 sen at the counter?",
     "There are no 1 sen coins in use",
     "Rounding for cash payments started on 1 April 2008."
    ],
    [
     "The old Malay word “ringgit” means what?",
     "Jagged",
     "It describes the serrated edges of the Spanish silver dollars once used in the region."
    ]
   ]
  },
  {
   "t": "Git Push --Force",
   "s": "For the devs. Everyone else, just minum.",
   "q": [
    [
     "What does “www” stand for?",
     "World Wide Web",
     "Still typed by uncles everywhere."
    ],
    [
     "What does CPU stand for?",
     "Central Processing Unit",
     "The brain of the computer."
    ],
    [
     "On most computers, what does Ctrl + Z do?",
     "Undo",
     "Cmd + Z on a Mac. Sadly it doesn't work on real life."
    ],
    [
     "What does USB stand for?",
     "Universal Serial Bus",
     "And yes, it takes three tries to plug in."
    ],
    [
     "What does PDF stand for?",
     "Portable Document Format",
     "The official file type of every government form."
    ]
   ]
  },
  {
   "t": "Kena Bagi Chop",
   "s": "Adulting. Bring your IC and 3 photocopies.",
   "q": [
    [
     "Which app shows your digital road tax and driving licence?",
     "MyJPJ",
     "JPJ's own app."
    ],
    [
     "What does EPF stand for?",
     "Employees Provident Fund",
     "KWSP in Malay. Your retirement savings."
    ],
    [
     "What's the minimum age for a car driving licence in Malaysia?",
     "17",
     "That's for a Class D licence."
    ],
    [
     "LHDN is the Malay name for which agency?",
     "The Inland Revenue Board",
     "Lembaga Hasil Dalam Negeri. The tax people."
    ],
    [
     "On your MyKad number, what do the first six digits show?",
     "Your date of birth",
     "Year, month, day, as YYMMDD."
    ]
   ]
  }
 ],
 "medium": [
  {
   "t": "Teh Tarik Theory",
   "s": "Mamak knowledge, boss. No kurang manis answers.",
   "q": [
    [
     "“Teh tarik” literally means what in English?",
     "Pulled tea",
     "The tea is poured back and forth between two mugs from a height to make it frothy."
    ],
    [
     "You order a “Milo Dinosaur”. What lands on your table?",
     "Iced Milo with a big heap of extra Milo powder on top",
     "The powder mountain is the whole point. Sugar rush guaranteed."
    ],
    [
     "Teh O vs teh C. What's the difference?",
     "Teh O has no milk; teh C has evaporated milk",
     "Both come with sugar unless you say kosong."
    ],
    [
     "A “Neslo” is a mix of which two drinks?",
     "Nescafé and Milo",
     "Coffee plus chocolate malt, for people who can't decide."
    ],
    [
     "Nasi kandar is named after the “kandar”. What was a kandar?",
     "A shoulder pole",
     "Early sellers in Penang carried rice and curries in two containers hanging from a pole on their shoulders."
    ]
   ]
  },
  {
   "t": "Scam or Legit?",
   "s": "Real headline or WhatsApp uncle forward? Say scam or legit.",
   "q": [
    [
     "“The Petronas Twin Towers were once the tallest buildings in the world.”",
     "Legit",
     "They held the title from 1998 to 2004, when Taipei 101 took over."
    ],
    [
     "“JPJ to install speed cameras on supermarket trolleys after makcik drifting complaints.”",
     "Scam",
     "Made up for this game. Please don't forward to the family group."
    ],
    [
     "“A Malaysian carmaker bought the British sports car brand Lotus.”",
     "Legit",
     "Proton bought Lotus in 1996, then sold it to China's Geely and Malaysia's Etika in 2017."
    ],
    [
     "“Football match moved to a padi field because the stadium was booked for a kenduri kahwin.”",
     "Scam",
     "Also made up. The pelamin always wins, but not like this."
    ],
    [
     "“Malaysia published official guidelines on how Muslims should pray in space.”",
     "Legit",
     "In 2007, before Malaysia's first astronaut flew to the International Space Station, the government issued a guidebook, including how to face Mecca in orbit."
    ]
   ]
  },
  {
   "t": "Jalan Sesak",
   "s": "Geography for people stuck in jam on the Federal Highway.",
   "q": [
    [
     "Ipoh is the capital of which state?",
     "Perak",
     "Come for the white coffee, stay for the tau foo fah."
    ],
    [
     "The PLUS North–South Expressway starts at Bukit Kayu Hitam by the Thai border. Which city does it end at?",
     "Johor Bahru",
     "The whole spine of the peninsula, plus R&R stops."
    ],
    [
     "Which is Malaysia's biggest state by area?",
     "Sarawak",
     "About 124,000 square km, nearly as big as the whole peninsula."
    ],
    [
     "Cameron Highlands: Perak or Pahang?",
     "Pahang",
     "Many people drive up from Tapah in Perak, which is why so many get this wrong."
    ],
    [
     "The southernmost point of mainland Asia is in Malaysia. Name it.",
     "Tanjung Piai, Johor",
     "The very tip of the continent, with mangrove boardwalks."
    ]
   ]
  },
  {
   "t": "Ringgit Rollercoaster",
   "s": "Year 2000 prices. Cue the ‘last time ah…’ stories. Closest guess wins.",
   "q": [
    [
     "A Big Mac cost about RM4.50 in 2000. Roughly what does one cost now?",
     "About RM14.50",
     "The Big Mac index had it at RM14.55 in July 2026, up from RM4.52 in 2000."
    ],
    [
     "How much was a stamp for a normal local letter in 2000?",
     "30 sen",
     "It doubled to 60 sen in 2010, the first rise in 18 years."
    ],
    [
     "In 2000, how many ringgit for one US dollar, and why was it so exact?",
     "RM3.80, because the ringgit was pegged",
     "The peg ran from 1998 to 2005. In late December 2026 it was about RM4.17."
    ],
    [
     "Roughly how much was a litre of premium petrol (RON97) in 2000?",
     "About RM1.10 to RM1.20",
     "It went up to RM1.20 in October 2000. In late December 2026, RON97 was RM3.70 and subsidised RON95 was RM1.99."
    ],
    [
     "What was Malaysia's national minimum wage in 2000?",
     "Trick question: there wasn't one",
     "It started in 2013 at RM900 a month (RM800 in Sabah, Sarawak and Labuan). It's RM1,700 now, rising to RM2,000 from June 2027."
    ]
   ]
  },
  {
   "t": "Git Push --Force",
   "s": "For the devs. Everyone else, just minum.",
   "q": [
    [
     "What does HTML stand for?",
     "HyperText Markup Language",
     "Not a programming language. Fight about it later."
    ],
    [
     "What does git push --force do, and why is your teammate crying?",
     "It overwrites the remote branch with your history",
     "Their commits that aren't in your branch are gone from the remote. Use --force-with-lease, please."
    ],
    [
     "HTTP status code 418 means what?",
     "I'm a teapot",
     "From a 1998 April Fools' spec, RFC 2324. Teh tarik approves."
    ],
    [
     "JavaScript's first version was famously written in about how many days?",
     "About 10 days",
     "Brendan Eich built it at Netscape in 1995. It shows."
    ],
    [
     "Unix time counts seconds from which exact moment?",
     "1 January 1970, 00:00:00 UTC",
     "The Unix epoch. Happy new year to it too."
    ]
   ]
  },
  {
   "t": "Kena Bagi Chop",
   "s": "Adulting. Bring your IC and 3 photocopies.",
   "q": [
    [
     "What does JPJ stand for?",
     "Jabatan Pengangkutan Jalan",
     "The Road Transport Department."
    ],
    [
     "At what age do Malaysians apply for their first MyKad?",
     "12",
     "Then you replace it at 18, with a slightly less awkward photo."
    ],
    [
     "Do Malaysians with private cars still have to display the road tax on the windscreen?",
     "No",
     "Since 10 February 2023 you can show the digital road tax in the MyJPJ app instead."
    ],
    [
     "You e-file your income tax with Form BE (no business income). What's the official deadline, and the usual e-filing grace date?",
     "30 April, with e-filing usually allowed until 15 May",
     "LHDN gave the 15 May extension again in 2026."
    ],
    [
     "What does SPR stand for, and what's the voting age now?",
     "Suruhanjaya Pilihan Raya; 18",
     "The Election Commission. Undi18 lowered the voting age and added automatic voter registration from December 2021."
    ]
   ]
  }
 ],
 "hard": [
  {
   "t": "Teh Tarik Theory",
   "s": "Mamak knowledge, boss. No kurang manis answers.",
   "q": [
    [
     "What's in a “teh halia”?",
     "Ginger tea",
     "Halia means ginger. Good for a sore throat, or so your mum says."
    ],
    [
     "You say “tapau” at the mamak. What do you want?",
     "To take it away",
     "The word comes from Cantonese."
    ],
    [
     "A “kopi cham”, or just “cham”, mixes which two drinks?",
     "Coffee and tea",
     "For people who need both kinds of caffeine."
    ],
    [
     "Roti canai is closely related to which South Indian flatbread?",
     "Parotta",
     "Flaky, layered and pan-fried, brought over by Indian Muslim cooks."
    ],
    [
     "What does “banjir” mean when you order nasi kandar banjir?",
     "Rice flooded with mixed curries",
     "Banjir means flood. The gravy goes everywhere."
    ]
   ]
  },
  {
   "t": "Scam or Legit?",
   "s": "Real headline or WhatsApp uncle forward? Say scam or legit.",
   "q": [
    [
     "“Malaysia's first astronaut flew to space in 2007.”",
     "Legit",
     "He flew to the International Space Station in October 2007."
    ],
    [
     "“New law requires every household to own a rice cooker by 2027.”",
     "Scam",
     "Made up. Though honestly, who doesn't have one?"
    ],
    [
     "“A Malaysian national car was named after the mouse deer.”",
     "Legit",
     "The Perodua Kancil. Kancil means mouse deer, the clever hero of Malay folk tales."
    ],
    [
     "“Dewan Rakyat votes to classify the durian as a national weapon.”",
     "Scam",
     "Made up. Its smell is another matter."
    ],
    [
     "“Peninsular Malaysia once moved its clocks forward 30 minutes so the whole country shares one time.”",
     "Legit",
     "On 1 January 1982, to match Sabah and Sarawak."
    ]
   ]
  },
  {
   "t": "Jalan Sesak",
   "s": "Geography for people stuck in jam on the Federal Highway.",
   "q": [
    [
     "The Federal Highway links Kuala Lumpur to which port town?",
     "Port Klang",
     "Built in the 1960s and jammed ever since."
    ],
    [
     "Miri is in which state?",
     "Sarawak",
     "An oil town near the Brunei border."
    ],
    [
     "Which is Malaysia's smallest state by area?",
     "Perlis",
     "Tiny, at the northern tip of the peninsula."
    ],
    [
     "What's the longest river in Malaysia?",
     "The Rajang River",
     "It flows through Sarawak for over 500 km."
    ],
    [
     "What's the royal town of Perak?",
     "Kuala Kangsar",
     "Home of the Sultan of Perak's palace. Ipoh is the state capital."
    ]
   ]
  },
  {
   "t": "Ringgit Rollercoaster",
   "s": "Year 2000 prices. Cue the ‘last time ah…’ stories. Closest guess wins.",
   "q": [
    [
     "Malaysia brought in GST in April 2015. At what rate?",
     "6%",
     "It was scrapped in 2018 and replaced with SST."
    ],
    [
     "What's the standard service tax rate in Malaysia now?",
     "8%",
     "It went up from 6% in March 2024."
    ],
    [
     "The RM1 coin stopped being legal tender in which year?",
     "2005",
     "On 7 December 2005, partly because of fakes."
    ],
    [
     "Malaysia once had RM500 and RM1,000 notes. When did they start being withdrawn?",
     "1999",
     "Demonetisation began on 1 July 1999."
    ],
    [
     "In which year did “RM” officially replace the “$” sign for the ringgit?",
     "1993",
     "Before that, prices were often written as M$."
    ]
   ]
  },
  {
   "t": "Git Push --Force",
   "s": "For the devs. Everyone else, just minum.",
   "q": [
    [
     "What does API stand for?",
     "Application Programming Interface",
     "How apps talk to each other."
    ],
    [
     "What's the default port for HTTPS?",
     "443",
     "Plain HTTP uses 80."
    ],
    [
     "Which Git command shows who last changed each line of a file?",
     "git blame",
     "Use it to find out it was you all along."
    ],
    [
     "Which programming language was created by Guido van Rossum?",
     "Python",
     "First released in 1991, named after Monty Python."
    ],
    [
     "Linus Torvalds created Linux. Which version control tool did he also create?",
     "Git",
     "He wrote it in 2005. You're using it right now."
    ]
   ]
  },
  {
   "t": "Kena Bagi Chop",
   "s": "Adulting. Bring your IC and 3 photocopies.",
   "q": [
    [
     "What does JPN stand for?",
     "Jabatan Pendaftaran Negara",
     "The National Registration Department, in charge of MyKad."
    ],
    [
     "Below age 60, what percentage of your salary goes to EPF from your side?",
     "11%",
     "Your employer adds 12% or 13% on top."
    ],
    [
     "How long must you hold a P (probationary) licence before it becomes a full licence?",
     "2 years",
     "Then you can upgrade to a competent driving licence."
    ],
    [
     "On a MyKad number, what do the 7th and 8th digits show?",
     "Where you were born",
     "A code for your state, or your country if born overseas."
    ],
    [
     "What's the name of Malaysia's demerit point system for driving offences?",
     "KEJARA",
     "Rack up 20 points and a P licence gets suspended."
    ]
   ]
  }
 ]
};

export function parseKey(k: unknown): { ci: number; r: number } | null {
  if (typeof k !== "string" || !/^\d-\d$/.test(k)) return null;
  const [ci, r] = k.split("-").map(Number);
  if (!QUESTIONS.medium[ci] || POINTS[r] === undefined) return null;
  return { ci, r };
}

/** The question behind a tile for a level. */
export function tileOf(level: Level, k: unknown) {
  const key = parseKey(k);
  if (!key) return null;
  const cat = QUESTIONS[level][key.ci];
  return { ...key, cat, q: cat.q[key.r], points: POINTS[key.r], sips: SIPS[key.r] };
}
