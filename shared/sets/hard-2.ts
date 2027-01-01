import type { Question } from "../questions";

// Hard, set 2. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
  [
   "In Penang, Indian rojak with peanut sauce has its own name. What is it?",
   "Pasembur",
   "Fritters, prawn cakes, cucumber and a thick sweet-spicy sauce."
  ],
  [
   "Most of Malaysia's early mamak families came from which Indian state?",
   "Tamil Nadu",
   "On India's south-east coast."
  ],
  [
   "Traditionally, which hand do you use to eat roti canai or banana leaf rice?",
   "The right hand",
   "The left hand stays off the food."
  ],
  [
   "What's rasam?",
   "A tangy, peppery soup",
   "Made with tamarind, tomato, pepper and spices, served with banana leaf rice."
  ],
  [
   "In “teh O”, what does the O mean?",
   "Black",
   "From the Hokkien word for black, because there's no milk."
  ]
 ],
 [
  [
   "“Malaysia's football team qualified for the 1980 Olympics but didn't go.”",
   "Legit",
   "Malaysia joined the boycott of the Moscow Games. The film Ola Bola is inspired by that era."
  ],
  [
   "“Malaysia applies to have ‘lah’ recognised as an official unit of emphasis.”",
   "Scam",
   "Made up, lah."
  ],
  [
   "“Istana Negara in Kuala Lumpur is the official home of Malaysia's King.”",
   "Legit",
   "The new Istana Negara opened in 2011."
  ],
  [
   "“Scientists confirm roti canai dough can stretch to the moon and back.”",
   "Scam",
   "Made up. The mamak uncle would try, though."
  ],
  [
   "“Labuan became a federal territory in 1984.”",
   "Legit",
   "It's an island off Sabah, and an offshore financial centre."
  ]
 ],
 [
  [
   "What's the capital of Terengganu?",
   "Kuala Terengganu",
   "Home of the Crystal Mosque."
  ],
  [
   "George Town in Penang was named after which British king?",
   "King George III",
   "Named by Francis Light in 1786."
  ],
  [
   "Roughly how long is the Second Penang Bridge?",
   "About 24 km",
   "Opened in 2014, it was then the longest bridge in Southeast Asia."
  ],
  [
   "Gunung Ledang, or Mount Ophir, sits on the border of which two states?",
   "Johor and Melaka",
   "Home of the legendary Puteri Gunung Ledang."
  ],
  [
   "What's the longest river in Sabah?",
   "The Kinabatangan",
   "Famous for proboscis monkeys and pygmy elephants."
  ]
 ],
 [
  [
   "What was the full name of the currency the ringgit replaced?",
   "The Malaya and British Borneo dollar",
   "Swapped one for one in 1967."
  ],
  [
   "On what exact date was the ringgit introduced?",
   "12 June 1967",
   "It was still called the Malaysian dollar in English for years."
  ],
  [
   "In which month of 1998 was the ringgit pegged at RM3.80 to the US dollar?",
   "September",
   "During the Asian Financial Crisis."
  ],
  [
   "What's on the back of the RM50 note?",
   "Oil palm trees",
   "A nod to one of Malaysia's biggest exports."
  ],
  [
   "What's the top personal income tax rate in Malaysia?",
   "30%",
   "For chargeable income above RM2 million."
  ]
 ],
 [
  [
   "What does grep stand for?",
   "Global regular expression print",
   "From an old Unix editor command, g/re/p."
  ],
  [
   "The Linux kernel is mostly written in which language?",
   "C",
   "With some Rust being added in recent years."
  ],
  [
   "Who created the C programming language?",
   "Dennis Ritchie",
   "At Bell Labs in the early 1970s."
  ],
  [
   "What's 2 to the power of 10?",
   "1,024",
   "Why a kilobyte is sometimes 1,024 bytes."
  ],
  [
   "What colour is the hex code #FFFFFF?",
   "White",
   "#000000 is black."
  ]
 ],
 [
  [
   "What's the legal blood alcohol limit for drivers in Malaysia?",
   "50 mg per 100 ml of blood",
   "Lowered in 2020 with much tougher drink-driving penalties."
  ],
  [
   "LHDN's e-invoicing started for the biggest businesses on what date?",
   "1 August 2024",
   "It was rolled out to smaller businesses in phases after that."
  ],
  [
   "What's i-Akaun?",
   "EPF's online account",
   "Check your balance without queuing at the counter."
  ],
  [
   "What's MyTentera?",
   "The ID card for the armed forces",
   "Issued to members of the Malaysian Armed Forces."
  ],
  [
   "Under the Employment Act, how many days of annual leave do you get after five years with one employer?",
   "16 days",
   "8 days under two years and 12 days from two to five years."
  ]
 ],
 [
  [
   "In a state with a sultan, what's the head of the state government called?",
   "Menteri Besar",
   "In the other states it's the Ketua Menteri, or chief minister."
  ],
  [
   "Since 2022, what's the head of Sarawak's government called?",
   "Premier",
   "The title was changed from Chief Minister."
  ],
  [
   "Mak Yong, a dance drama recognised by UNESCO, comes from which state?",
   "Kelantan",
   "It mixes dance, song, acting and music."
  ],
  [
   "In which year did Malaysians first reach the top of Mount Everest?",
   "1997",
   "M. Magendran and N. Mohanadas reached the summit in May 1997."
  ],
  [
   "Malaysia won its first Paralympic gold medals at which Games?",
   "Rio 2016",
   "Three golds, in athletics."
  ]
 ],
 [
  [
   "“Wah, the rendang here is next level. Tender, flavourful, and not too spicy — just the way I like it. Definitely coming back!” Real Malaysian or AI?",
   "AI",
   "Starts local, then three tidy adjectives and an em-dash give it away."
  ],
  [
   "“Tmr I WFH, so can collect the parcel. Just tell the abang leave at the door” Real Malaysian or AI?",
   "Real Malaysian",
   "Calling the delivery guy “abang”. Real."
  ],
  [
   "“Sure, see you at the kopitiam later. I'll have my usual kopi-o kosong with extra condensed milk.” Real Malaysian or AI?",
   "AI",
   "Kopi-o kosong means black with no sugar. Condensed milk makes no sense."
  ],
  [
   "“Don't simply simply sign. Read first, later kena trick” Real Malaysian or AI?",
   "Real Malaysian",
   "“Simply simply” means anyhow. Very Malaysian."
  ],
  [
   "“Eh, tomorrow's public holiday right? Merdeka Day, 16 September! Going balik kampung?” Real Malaysian or AI?",
   "AI",
   "Merdeka is 31 August. 16 September is Malaysia Day."
  ]
 ]
];

export default set;
