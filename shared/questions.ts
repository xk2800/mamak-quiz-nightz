// The 30 questions. Answers were checked in late December 2026.
// Ringgit Rollercoaster prices are approximate; the fake headlines are made up.

export type Question = [question: string, answer: string, note: string];
export interface Category { t: string; s: string; q: Question[] }

export const POINTS = [200, 400, 600, 800, 1000] as const;
export const SIPS = [1, 2, 2, 3, 3] as const;

export const CATEGORIES: Category[] = [
 {t:"Teh Tarik Theory",s:"Mamak knowledge, boss. No kurang manis answers.",q:[
  ["“Teh tarik” literally means what in English?","Pulled tea","The tea is poured back and forth between two mugs from a height to make it frothy."],
  ["You order a “Milo Dinosaur”. What lands on your table?","Iced Milo with a big heap of extra Milo powder on top","The powder mountain is the whole point. Sugar rush guaranteed."],
  ["Teh O vs teh C. What's the difference?","Teh O has no milk; teh C has evaporated milk","Both come with sugar unless you say kosong."],
  ["A “Neslo” is a mix of which two drinks?","Nescafé and Milo","Coffee plus chocolate malt, for people who can't decide."],
  ["Nasi kandar is named after the “kandar”. What was a kandar?","A shoulder pole","Early sellers in Penang carried rice and curries in two containers hanging from a pole on their shoulders."]]},
 {t:"Scam or Legit?",s:"Real headline or WhatsApp uncle forward? Say scam or legit.",q:[
  ["“The Petronas Twin Towers were once the tallest buildings in the world.”","Legit","They held the title from 1998 to 2004, when Taipei 101 took over."],
  ["“JPJ to install speed cameras on supermarket trolleys after makcik drifting complaints.”","Scam","Made up for this game. Please don't forward to the family group."],
  ["“A Malaysian carmaker bought the British sports car brand Lotus.”","Legit","Proton bought Lotus in 1996, then sold it to China's Geely and Malaysia's Etika in 2017."],
  ["“Football match moved to a padi field because the stadium was booked for a kenduri kahwin.”","Scam","Also made up. The pelamin always wins, but not like this."],
  ["“Malaysia published official guidelines on how Muslims should pray in space.”","Legit","In 2007, before Malaysia's first astronaut flew to the International Space Station, the government issued a guidebook, including how to face Mecca in orbit."]]},
 {t:"Jalan Sesak",s:"Geography for people stuck in jam on the Federal Highway.",q:[
  ["Ipoh is the capital of which state?","Perak","Come for the white coffee, stay for the tau foo fah."],
  ["The PLUS North–South Expressway starts at Bukit Kayu Hitam by the Thai border. Which city does it end at?","Johor Bahru","The whole spine of the peninsula, plus R&R stops."],
  ["Which is Malaysia's biggest state by area?","Sarawak","About 124,000 square km, nearly as big as the whole peninsula."],
  ["Cameron Highlands: Perak or Pahang?","Pahang","Many people drive up from Tapah in Perak, which is why so many get this wrong."],
  ["The southernmost point of mainland Asia is in Malaysia. Name it.","Tanjung Piai, Johor","The very tip of the continent, with mangrove boardwalks."]]},
 {t:"Ringgit Rollercoaster",s:"Year 2000 prices. Cue the ‘last time ah…’ stories. Closest guess wins.",q:[
  ["A Big Mac cost about RM4.50 in 2000. Roughly what does one cost now?","About RM14.50","The Big Mac index had it at RM14.55 in July 2026, up from RM4.52 in 2000."],
  ["How much was a stamp for a normal local letter in 2000?","30 sen","It doubled to 60 sen in 2010, the first rise in 18 years."],
  ["In 2000, how many ringgit for one US dollar, and why was it so exact?","RM3.80, because the ringgit was pegged","The peg ran from 1998 to 2005. In late December 2026 it was about RM4.17."],
  ["Roughly how much was a litre of premium petrol (RON97) in 2000?","About RM1.10 to RM1.20","It went up to RM1.20 in October 2000. In late December 2026, RON97 was RM3.70 and subsidised RON95 was RM1.99."],
  ["What was Malaysia's national minimum wage in 2000?","Trick question: there wasn't one","It started in 2013 at RM900 a month (RM800 in Sabah, Sarawak and Labuan). It's RM1,700 now, since February 2025."]]},
 {t:"Git Push --Force",s:"For the devs. Everyone else, just minum.",q:[
  ["What does HTML stand for?","HyperText Markup Language","Not a programming language. Fight about it later."],
  ["What does git push --force do, and why is your teammate crying?","It overwrites the remote branch with your history","Their commits that aren't in your branch are gone from the remote. Use --force-with-lease, please."],
  ["HTTP status code 418 means what?","I'm a teapot","From a 1998 April Fools' spec, RFC 2324. Teh tarik approves."],
  ["JavaScript's first version was famously written in about how many days?","About 10 days","Brendan Eich built it at Netscape in 1995. It shows."],
  ["Unix time counts seconds from which exact moment?","1 January 1970, 00:00:00 UTC","The Unix epoch. Happy new year to it too."]]},
 {t:"Kena Bagi Chop",s:"Adulting. Bring your IC and 3 photocopies.",q:[
  ["What does JPJ stand for?","Jabatan Pengangkutan Jalan","The Road Transport Department."],
  ["At what age do Malaysians apply for their first MyKad?","12","Then you replace it at 18, with a slightly less awkward photo."],
  ["Do Malaysians with private cars still have to display the road tax on the windscreen?","No","Since 10 February 2023 you can show the digital road tax in the MyJPJ app instead."],
  ["You e-file your income tax with Form BE (no business income). What's the official deadline, and the usual e-filing grace date?","30 April, with e-filing usually allowed until 15 May","LHDN gave the 15 May extension again in 2026."],
  ["What does SPR stand for, and what's the voting age now?","Suruhanjaya Pilihan Raya; 18","The Election Commission. Undi18 lowered the voting age and added automatic voter registration from December 2021."]]}
];

export type TileKey = `${number}-${number}`;

export function parseKey(k: unknown): { ci: number; r: number } | null {
  if (typeof k !== "string" || !/^\d-\d$/.test(k)) return null;
  const [ci, r] = k.split("-").map(Number);
  if (!CATEGORIES[ci] || POINTS[r] === undefined) return null;
  return { ci, r };
}
