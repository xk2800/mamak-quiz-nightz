import type { Question } from "../questions";

// Hard, set 3. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
  [
   "What's sambar?",
   "A lentil and vegetable stew",
   "Tangy with tamarind. It comes with thosai and idli."
  ],
  [
   "Maggi, the brand behind Maggi goreng, was started in which country?",
   "Switzerland",
   "Founded by Julius Maggi in the 1880s."
  ],
  [
   "Milo was first made in which country?",
   "Australia",
   "In 1934. Malaysians just drink it like it's theirs."
  ],
  [
   "What is ghee?",
   "Clarified butter",
   "Butter with the milk solids cooked off. Used in roti and biryani."
  ],
  [
   "What does “lepak” mean, as in lepak at the mamak?",
   "To hang out and relax",
   "The national hobby, best done over teh tarik."
  ]
 ],
 [
  [
   "“Petaling Jaya was built as Malaysia's first satellite town.”",
   "Legit",
   "Planned in the 1950s to ease crowding in Kuala Lumpur."
  ],
  [
   "“KLIA to let you check in only by WhatsApp voice note.”",
   "Scam",
   "Made up. Imagine the queue."
  ],
  [
   "“Malaysia launched its first satellite, MEASAT-1, in 1996.”",
   "Legit",
   "It carried Astro's first satellite TV broadcasts."
  ],
  [
   "“Parliament rules that pineapple on pizza is unconstitutional.”",
   "Scam",
   "Made up. The debate continues at home."
  ],
  [
   "“The Second Penang Bridge was the longest bridge in Southeast Asia when it opened.”",
   "Legit",
   "About 24 km long, opened in 2014."
  ]
 ],
 [
  [
   "Rantau Panjang, a busy border town with Thailand, is in which state?",
   "Kelantan",
   "Just across from Sungai Golok in Thailand."
  ],
  [
   "Bako National Park is in which state?",
   "Sarawak",
   "Near Kuching, known for proboscis monkeys."
  ],
  [
   "The East Coast Expressway links KL with Kuantan and which other state capital?",
   "Kuala Terengganu",
   "The second stretch runs from Kuantan to Kuala Terengganu."
  ],
  [
   "What's the highest mountain in Sarawak?",
   "Mount Murud",
   "About 2,424 metres."
  ],
  [
   "Pangkor Island belongs to which state?",
   "Perak",
   "Off the coast near Lumut."
  ]
 ],
 [
  [
   "When Malaysia brought in GST in 2015, which tax did it replace?",
   "SST",
   "Sales and Service Tax. SST then came back in 2018."
  ],
  [
   "SST returned after GST was scrapped. On what date?",
   "1 September 2018",
   "GST was zero-rated from June to August 2018."
  ],
  [
   "What share of your EPF contributions goes to Akaun Persaraan, the retirement account?",
   "75%",
   "The rest is split between two other accounts."
  ],
  [
   "What does Lembaga Tabung Haji help Malaysians save for?",
   "The Hajj pilgrimage",
   "Set up in 1963."
  ],
  [
   "Which mountain shares the back of the RM100 note with Kinabalu?",
   "Mount Api",
   "In Sarawak's Gunung Mulu National Park."
  ]
 ],
 [
  [
   "What does the HTTP status 301 mean?",
   "Moved Permanently",
   "A permanent redirect."
  ],
  [
   "What does CORS stand for?",
   "Cross-Origin Resource Sharing",
   "The error every frontend dev has met."
  ],
  [
   "In databases, what does ACID stand for?",
   "Atomicity, Consistency, Isolation, Durability",
   "What makes transactions reliable."
  ],
  [
   "What's the time complexity of binary search?",
   "O(log n)",
   "It halves the search space each step."
  ],
  [
   "What's the name of Rust's crab mascot?",
   "Ferris",
   "Rust developers call themselves Rustaceans."
  ]
 ],
 [
  [
   "In which year did the MyKad come out?",
   "2001",
   "One of the first government smart ID cards in the world."
  ],
  [
   "How many digits does a MyKad number have?",
   "12",
   "Birth date, birthplace code, then four more."
  ],
  [
   "What does the last digit of a MyKad number tell you?",
   "Whether the holder is male or female",
   "Odd for male, even for female."
  ],
  [
   "Which Puspakom inspection do you need to transfer a used car to a new owner?",
   "The M.V. 15 inspection, still called B5 by most people",
   "It checks the car's identity before the name change. The report was renamed from B5 in November 2024."
  ],
  [
   "What's MyDigital ID?",
   "Malaysia's national digital identity",
   "One login for government services online."
  ]
 ],
 [
  [
   "What's the title of the ruler of Negeri Sembilan?",
   "Yang di-Pertuan Besar",
   "Chosen by the state's four ruling chiefs."
  ],
  [
   "The tune of Negaraku came from which state's anthem?",
   "Perak's",
   "The Perak state anthem, Allah Lanjutkan Usia Sultan."
  ],
  [
   "In which year was Petronas founded?",
   "1974",
   "It owns the Twin Towers, among much else."
  ],
  [
   "Dikir barat, a group singing performance, comes from which state?",
   "Kelantan",
   "Teams sing and clap in call-and-response style."
  ],
  [
   "Who is Malaysia's longest-serving Prime Minister?",
   "Mahathir Mohamad",
   "He led the country for 22 years, from 1981 to 2003."
  ]
 ],
 [
  [
   "“Sorry ah, my bad. I thought the meeting 3pm, rupanya 2pm” Real Malaysian or AI?",
   "Real Malaysian",
   "“Rupanya” in the middle of English. Real."
  ],
  [
   "“I went to the pasar malam in Taman Tun, and the roti john was really good meh.” Real Malaysian or AI?",
   "AI",
   "“Meh” shows doubt. It can't end a statement of praise."
  ],
  [
   "“Oi who took my Tupperware from the pantry fridge? The blue one. Just return, no questions asked” Real Malaysian or AI?",
   "Real Malaysian",
   "Every office pantry has had this message."
  ],
  [
   "“Your kid so geng already ah, last time still so small. Time fly” Real Malaysian or AI?",
   "Real Malaysian",
   "“Geng”, “last time still so small” and “time fly”. Real."
  ],
  [
   "“Drive safe balik kampung! Remember, in Malaysia we drive on the right side of the road, so stay alert lah.” Real Malaysian or AI?",
   "AI",
   "Malaysia drives on the left. A confident wrong fact."
  ]
 ]
];

export default set;
