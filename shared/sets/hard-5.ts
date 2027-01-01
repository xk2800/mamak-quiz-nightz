import type { Question } from "../questions";

// Hard, set 5. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
  [
   "Roti canai and chapati are cooked on a flat pan called what?",
   "A tawa",
   "A heavy flat griddle."
  ],
  [
   "Which long-grain rice is usually used for biryani?",
   "Basmati",
   "Long, fragrant grains that stay separate."
  ],
  [
   "Kesari is a sweet made mainly from what?",
   "Semolina",
   "Cooked with sugar and ghee, often bright orange or yellow."
  ],
  [
   "Murtabak's name is said to come from an Arabic word meaning what?",
   "Folded",
   "From “mutabbaq”."
  ],
  [
   "The “teh” in teh tarik is usually which kind of tea?",
   "Black tea",
   "Strong black tea, often brewed from tea dust for a bold taste."
  ]
 ],
 [
  [
   "“The Prime Minister's office moved to Putrajaya in 1999.”",
   "Legit",
   "Government offices moved in from Kuala Lumpur around then."
  ],
  [
   "“Malaysia to build a bridge to Australia for easier holidays.”",
   "Scam",
   "Made up. Cuti-cuti still needs a flight."
  ],
  [
   "“Kellie's Castle in Perak was built by a Scottish planter and never finished.”",
   "Legit",
   "William Kellie Smith died in 1926 before it was done."
  ],
  [
   "“‘Sikit-sikit, lama-lama jadi bukit’ becomes an official building rule.”",
   "Scam",
   "Made up. Little by little still doesn't build a hill legally."
  ],
  [
   "“Malaysia was one of the five countries that founded ASEAN in 1967.”",
   "Legit",
   "With Indonesia, the Philippines, Singapore and Thailand."
  ]
 ],
 [
  [
   "Merdeka 118 ranks where among the world's tallest buildings?",
   "Second tallest",
   "Only Dubai's Burj Khalifa is taller."
  ],
  [
   "What's the largest island that lies fully within Malaysia?",
   "Banggi Island",
   "Off the northern tip of Sabah."
  ],
  [
   "Kuala Lumpur became a federal territory in which year?",
   "1974",
   "Before that it was part of Selangor."
  ],
  [
   "The first Penang Bridge opened in which year?",
   "1985",
   "It linked the island to Seberang Perai."
  ],
  [
   "Which river runs through Kuching?",
   "The Sarawak River",
   "Walk along the waterfront at sunset."
  ]
 ],
 [
  [
   "Which 1997 crisis led Malaysia to peg the ringgit a year later?",
   "The Asian Financial Crisis",
   "The peg lasted until 2005."
  ],
  [
   "When the ringgit's US dollar peg ended in July 2005, what replaced it?",
   "A managed float against a basket of currencies",
   "Bank Negara announced it on 21 July 2005."
  ],
  [
   "What's DuitNow?",
   "Malaysia's national instant transfer and QR payment service",
   "Pay with a phone number, IC number or QR code."
  ],
  [
   "Budget 2027 proposes that the 30% top tax rate should start from what chargeable income?",
   "RM1 million",
   "Down from RM2 million. It's a proposal until it becomes law."
  ],
  [
   "Touch 'n Go was first used at which toll plaza in 1997?",
   "Jalan Pahang",
   "In Kuala Lumpur, in March 1997."
  ]
 ],
 [
  [
   "Node.js was first released in which year?",
   "2009",
   "Created by Ryan Dahl."
  ],
  [
   "What does the HTTP status 429 mean?",
   "Too Many Requests",
   "You're being rate limited. Slow down."
  ],
  [
   "The first recorded computer “bug” in 1947 was literally what?",
   "A moth",
   "Found stuck in a relay of the Harvard Mark II computer."
  ],
  [
   "What's the largest number an unsigned 8-bit integer can hold?",
   "255",
   "Eight bits give 256 values, from 0 to 255."
  ],
  [
   "What does XSS stand for?",
   "Cross-Site Scripting",
   "Sneaking scripts into someone else's web page."
  ]
 ],
 [
  [
   "What does NRIC stand for?",
   "National Registration Identity Card",
   "The formal name for your IC."
  ],
  [
   "Which 1955 law sets minimum rights for most workers in Peninsular Malaysia?",
   "The Employment Act 1955",
   "Updated in 2023 with more leave and shorter hours."
  ],
  [
   "What does SPM stand for?",
   "Sijil Pelajaran Malaysia",
   "The big Form 5 exam."
  ],
  [
   "UPSR, the Year 6 exam, was abolished in which year?",
   "2021",
   "Schools moved to classroom-based assessment."
  ],
  [
   "What does MARA stand for?",
   "Majlis Amanah Rakyat",
   "Known for its colleges and study loans."
  ]
 ],
 [
  [
   "Which 1824 treaty split the Malay world between the British and the Dutch?",
   "The Anglo-Dutch Treaty",
   "It's why Malaysia and Indonesia took different paths."
  ],
  [
   "The 1874 Pangkor Treaty brought a British Resident to which state?",
   "Perak",
   "The start of British control in the Malay states."
  ],
  [
   "Which short-lived 1946 union was replaced by the Federation of Malaya in 1948?",
   "The Malayan Union",
   "It was widely opposed and lasted about two years."
  ],
  [
   "What did the Reid Commission draft in the 1950s?",
   "Malaya's constitution",
   "For independence in 1957."
  ],
  [
   "Who was Malaysia's first King?",
   "Tuanku Abdul Rahman",
   "Of Negeri Sembilan. His face is on every ringgit note."
  ]
 ],
 [
  [
   "“Just reached KLIA2, the queue at immigration damn long. Tell mummy I'm ok” Real Malaysian or AI?",
   "Real Malaysian",
   "People still say KLIA2 though it's now KLIA Terminal 2. Real."
  ],
  [
   "“Reminder: the Touch 'n Go card works on all LRT lines, MRT lines and for paying at every pasar malam stall.” Real Malaysian or AI?",
   "AI",
   "Pasar malam stalls take cash or QR, not a Touch 'n Go card. Confident overclaim."
  ],
  [
   "“Happy Thaipusam, everyone! Wishing you a joyful celebration as devotees carry kavadi up the 272 steps at Batu Caves in Penang.” Real Malaysian or AI?",
   "AI",
   "The 272 steps are right, but Batu Caves is in Selangor, not Penang."
  ],
  [
   "“Pasar pagi got fresh ikan kembung today, I buy for you also?” Real Malaysian or AI?",
   "Real Malaysian",
   "“Got fresh ikan kembung” and “I buy for you also?”. Real."
  ],
  [
   "“Thanks for the ride! Next time I'll belanja you lunch, my treat.” Real Malaysian or AI?",
   "AI",
   "Belanja already means “my treat”. Saying both is a giveaway."
  ]
 ]
];

export default set;
