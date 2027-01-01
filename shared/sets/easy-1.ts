import type { Question } from "../questions";

// Easy, set 1. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
  [
   "Who was Malaysia's first Prime Minister?",
   "Tunku Abdul Rahman",
   "Known as Bapa Kemerdekaan, the Father of Independence."
  ],
  [
   "What's the name of Malaysia's national anthem?",
   "Negaraku",
   "Means “my country”."
  ],
  [
   "What's Malaysia's national language?",
   "Malay (Bahasa Melayu)",
   "English is widely used too."
  ],
  [
   "Which festival marks the end of Ramadan?",
   "Hari Raya Aidilfitri",
   "Time for ketupat, rendang and open houses."
  ],
  [
   "Which Hindu festival is known as the festival of lights?",
   "Deepavali",
   "Homes are lit with oil lamps and decorated with kolam."
  ]
 ],
 [
  [
   "“Bro where you? I reach mamak already. Order you teh o ais limau ok” Real Malaysian or AI?",
   "Real Malaysian",
   "“Reach already” and ordering for a friend without asking. Very normal."
  ],
  [
   "“Good evening esteemed neighbours! Kindly be reminded lah that the rubbish collection lah is on Tuesday lah. Thank you lah!” Real Malaysian or AI?",
   "AI",
   "Too many lah, and a posh “esteemed” next to them. Nobody talks like that."
  ],
  [
   "“Who last one left? Pls off the aircond and close the light, TNB bill damn high” Real Malaysian or AI?",
   "Real Malaysian",
   "“Off the aircond”, “close the light” and blaming TNB. Classic."
  ],
  [
   "“Nasi lemak — Malaysia's beloved national dish — is a delightful symphony of coconut rice, sambal and anchovies.” Real Malaysian or AI?",
   "AI",
   "Em-dashes and a “delightful symphony” in a Google review. Chatbot writing."
  ],
  [
   "“Lost cat!! Orange colour, very fat, name Oyen. Last seen near block C. Pls call if see. Got reward” Real Malaysian or AI?",
   "Real Malaysian",
   "Every orange cat is Oyen. “Got reward” seals it."
  ]
 ]
];

export default set;
