import type { Question } from "../questions";

// Hard, set 1. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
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
 ],
 [
  [
   "Tugu Negara, the National Monument, was sculpted by the same artist as which US war memorial?",
   "The Iwo Jima memorial",
   "Sculptor Felix de Weldon made both."
  ],
  [
   "In which year did the Dutch take Melaka from the Portuguese?",
   "1641",
   "The British took over later, in 1824."
  ],
  [
   "In which year was the Malaysian flag officially named the Jalur Gemilang?",
   "1997",
   "It was unveiled on 31 August 1997."
  ],
  [
   "How many members sit in the Dewan Negara, the Senate?",
   "70",
   "26 are elected by state assemblies and 44 are appointed."
  ],
  [
   "Which sport won Malaysia its first Olympic medal, at Barcelona 1992?",
   "Badminton",
   "A bronze for the men's doubles pair Razif and Jalani Sidek."
  ]
 ],
 [
  [
   "“Ok noted. Later I check with the contractor then update you all” Real Malaysian or AI?",
   "Real Malaysian",
   "“Ok noted” and “update you all”. Standard work chat."
  ],
  [
   "“Nasi kandar here damn power, banjir kuah some more. Whole plate with ayam, telur and sayur only RM3.50.” Real Malaysian or AI?",
   "AI",
   "The slang is right, but a plate like that costs well over RM10 now. Wrong price."
  ],
  [
   "“Anyone know good mechanic around Kepong? My car aircond only blow hot air” Real Malaysian or AI?",
   "Real Malaysian",
   "Dropped articles and “aircond only blow hot air”. Real."
  ],
  [
   "“Lah, I'm already here. Where are you?” Real Malaysian or AI?",
   "AI",
   "Lah comes after words, not at the start of a sentence."
  ],
  [
   "“The cendol uncle at the corner raise price already, now RM4. Still worth it la” Real Malaysian or AI?",
   "Real Malaysian",
   "“Raise price already” and a realistic price. Real."
  ]
 ]
];

export default set;
