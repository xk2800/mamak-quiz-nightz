import type { Question } from "../questions";

// Medium, set 2. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
  [
   "Murtabak is usually stuffed with minced meat, egg and what vegetable?",
   "Onion",
   "Served with pickled onions and curry on the side."
  ],
  [
   "Roti tissue is famous for being served in what shape?",
   "A tall, thin cone",
   "Often drizzled with condensed milk and sugar."
  ],
  [
   "Thosai batter is made from rice and which other ingredient?",
   "Black lentils (urad dal)",
   "The batter is fermented overnight for that slight sourness."
  ],
  [
   "In Penang, “peng” at the end of your drink order means what?",
   "Iced",
   "It's Hokkien. Teh peng is iced milk tea."
  ],
  [
   "Nasi kandar started out in which state?",
   "Penang",
   "It's still the place to queue for it at midnight."
  ]
 ],
 [
  [
   "“Kuala Lumpur hosted the 1998 Commonwealth Games, the first in Asia.”",
   "Legit",
   "Held at the Bukit Jalil stadium, built for the Games."
  ],
  [
   "“Penang Bridge to get a special lane just for durian lorries.”",
   "Scam",
   "Made up, though durian season traffic feels like it."
  ],
  [
   "“Badminton star Lee Chong Wei was ranked world No. 1.”",
   "Legit",
   "He held the top spot for years, including 199 weeks straight."
  ],
  [
   "“Shopping malls must now play dangdut in every lift.”",
   "Scam",
   "Made up. Lift music stays boring."
  ],
  [
   "“Mount Kinabalu's national park is a UNESCO World Heritage Site.”",
   "Legit",
   "Kinabalu Park was listed in 2000."
  ]
 ],
 [
  [
   "What's the capital of Kedah?",
   "Alor Setar",
   "Home of the Alor Setar Tower."
  ],
  [
   "Which state is known as Malaysia's rice bowl?",
   "Kedah",
   "Endless padi fields."
  ],
  [
   "The country of Brunei is surrounded by which Malaysian state?",
   "Sarawak",
   "Brunei is split into two pieces, both bordered by Sarawak."
  ],
  [
   "What's the highest mountain in Peninsular Malaysia?",
   "Gunung Tahan",
   "About 2,187 metres, in Taman Negara, Pahang."
  ],
  [
   "The Second Link bridge joins Johor to which part of Singapore?",
   "Tuas",
   "The causeway goes to Woodlands. The Second Link goes to Tuas."
  ]
 ],
 [
  [
   "With the BUDI95 subsidy, what does a litre of RON95 cost eligible Malaysians?",
   "RM1.99",
   "That was the subsidised price in late December 2026. Without it, RON95 was about RM3.37."
  ],
  [
   "In which year did the ringgit replace the old dollar?",
   "1967",
   "On 12 June 1967, one for one."
  ],
  [
   "Bank Negara Malaysia was set up in which year?",
   "1959",
   "Two years after Merdeka."
  ],
  [
   "Malaysia's minimum wage goes up in June 2027. To how much a month?",
   "RM2,000",
   "Announced in Budget 2027. It's RM1,700 until then."
  ],
  [
   "Which bird is on the back of the RM5 note?",
   "The rhinoceros hornbill",
   "Sarawak's state bird."
  ]
 ],
 [
  [
   "What does SQL stand for?",
   "Structured Query Language",
   "For talking to databases."
  ],
  [
   "What does CSS stand for?",
   "Cascading Style Sheets",
   "Makes web pages look nice, or broken."
  ],
  [
   "What does DNS do?",
   "Turns domain names into IP addresses",
   "The internet's phone book."
  ],
  [
   "What does the HTTP error 404 mean?",
   "Not Found",
   "The page you want isn't there."
  ],
  [
   "Who invented the World Wide Web?",
   "Tim Berners-Lee",
   "At CERN, in 1989."
  ]
 ],
 [
  [
   "How often must Malaysia hold a general election?",
   "At least every five years",
   "Parliament dissolves automatically after five years."
  ],
  [
   "Under the Employment Act, how many days of paid annual leave do you get in your first two years?",
   "8 days",
   "It goes up to 12, then 16, with longer service."
  ],
  [
   "What does PCB on your payslip stand for?",
   "Potongan Cukai Bulanan",
   "Monthly tax deduction, taken straight from your salary."
  ],
  [
   "What's an EA form?",
   "Your employer's yearly statement of your pay",
   "You need it to file your income tax."
  ],
  [
   "Before you can renew your road tax, what must you have?",
   "Valid motor insurance",
   "At least third-party cover."
  ]
 ],
 [
  [
   "Kaamatan is a harvest festival celebrated mainly in which state?",
   "Sabah",
   "Celebrated by the Kadazan-Dusun communities at the end of May."
  ],
  [
   "During Thaipusam, what do many devotees carry?",
   "A kavadi",
   "An ornate frame carried as an offering, often up to Batu Caves."
  ],
  [
   "Which raw fish salad is tossed high for good luck at Chinese New Year?",
   "Yee sang",
   "The higher you toss, the better your luck, they say."
  ],
  [
   "What is a keris?",
   "A traditional dagger",
   "Famous for its wavy blade."
  ],
  [
   "What is wayang kulit?",
   "Shadow puppet theatre",
   "Leather puppets are lit from behind a screen."
  ]
 ],
 [
  [
   "“Tomorrow cuti or not? Got people say Agong birthday” Real Malaysian or AI?",
   "Real Malaysian",
   "“Cuti or not?” and “got people say”. Real."
  ],
  [
   "“Just had the most amazing teh tarik at a hidden gem in Bukit Bintang — perfectly frothy, beautifully balanced, and only RM2! Highly recommend for anyone seeking an authentic experience.” Real Malaysian or AI?",
   "AI",
   "“Hidden gem”, three adjectives, an em-dash and an “authentic experience”."
  ],
  [
   "“Alamak I left my IC at home. Can use driving licence or not?” Real Malaysian or AI?",
   "Real Malaysian",
   "“Alamak” and “can or not?”. Real panic."
  ],
  [
   "“Meet at KLCC, the famous twin towers in Johor Bahru, at 7pm ya!” Real Malaysian or AI?",
   "AI",
   "KLCC is in Kuala Lumpur. A wrong local place is a classic AI slip."
  ],
  [
   "“Selamat Hari Raya Aidilfitri! Enjoy the ang pao from your grandparents!” Real Malaysian or AI?",
   "AI",
   "Ang pao is for Chinese New Year. At Raya it's duit raya."
  ]
 ]
];

export default set;
