import type { Question } from "../questions";

// Medium, set 3. One array per category (eight), in board order, five questions each (200 to 1000).
const set: Question[][] = [
 [
  [
   "The word “mamak” comes from a Tamil word for whom?",
   "Uncle",
   "From “mama”, meaning uncle. It became the name for Indian Muslim shops and their owners."
  ],
  [
   "What's a roti bom?",
   "A small, thick, sweet roti canai",
   "Usually with margarine and sugar inside. Heavy but worth it."
  ],
  [
   "Milo Dinosaur gets bigger. What's usually added to make a Milo Godzilla?",
   "Ice cream",
   "A scoop on top, sometimes whipped cream instead."
  ],
  [
   "A vadai is a fried snack made mainly from what?",
   "Lentils",
   "Crispy outside, soft inside, often with a hole in the middle."
  ],
  [
   "Idli are soft white cakes cooked how?",
   "Steamed",
   "Made from fermented rice and lentil batter, eaten with chutney and sambar."
  ]
 ],
 [
  [
   "“Malaysia hosted Formula 1 races at Sepang from 1999 to 2017.”",
   "Legit",
   "The Malaysian Grand Prix ran for 19 seasons."
  ],
  [
   "“KL traffic lights to play dangdut while they're red.”",
   "Scam",
   "Made up. The horns are music enough."
  ],
  [
   "“Malaysia's King is chosen from nine state rulers, usually by rotation, every five years.”",
   "Legit",
   "The Conference of Rulers elects the Yang di-Pertuan Agong."
  ],
  [
   "“MRT to add a hammock carriage for sleepy commuters.”",
   "Scam",
   "Made up. Keep standing, boss."
  ],
  [
   "“Squash player Nicol David was world No. 1 for over 100 months in a row.”",
   "Legit",
   "One of the longest reigns in any sport."
  ]
 ],
 [
  [
   "What's the capital of Pahang?",
   "Kuantan",
   "The biggest city on the east coast."
  ],
  [
   "What's the longest river in Peninsular Malaysia?",
   "Sungai Pahang",
   "It flows across Pahang to the South China Sea."
  ],
  [
   "Genting Highlands sits on the border of which two states?",
   "Pahang and Selangor",
   "Cold air and casinos."
  ],
  [
   "Kota Kinabalu used to be called what?",
   "Jesselton",
   "It was renamed in 1967."
  ],
  [
   "Sipadan, the famous dive island, belongs to which state?",
   "Sabah",
   "Turtles, barracuda and very limited permits."
  ]
 ],
 [
  [
   "Roughly what did the first Proton Saga cost in 1985?",
   "About RM17,500",
   "Around RM17,575 for the launch model."
  ],
  [
   "In which year did RON95 replace RON92 at Malaysian pumps?",
   "2009",
   "From 1 September 2009."
  ],
  [
   "Touch 'n Go cards first went into use in which year?",
   "1997",
   "First used at a KL toll plaza in March 1997."
  ],
  [
   "EPF, Malaysia's retirement fund, was set up in which year?",
   "1951",
   "On 1 October 1951, before Merdeka."
  ],
  [
   "The orange RM20 note came back into circulation in which year?",
   "2012",
   "It had been missing for years before that."
  ]
 ],
 [
  [
   "What does JSON stand for?",
   "JavaScript Object Notation",
   "The data format every API loves."
  ],
  [
   "What does npm manage?",
   "JavaScript packages",
   "npm started as Node Package Manager."
  ],
  [
   "Which company created the Java programming language?",
   "Sun Microsystems",
   "Released in 1995. Oracle bought Sun later."
  ],
  [
   "What does IDE stand for?",
   "Integrated Development Environment",
   "Like VS Code or IntelliJ."
  ],
  [
   "Which IP address means “this computer”?",
   "127.0.0.1",
   "Also known as localhost. There's no place like it."
  ]
 ],
 [
  [
   "How many days of maternity leave does the Employment Act give?",
   "98 days",
   "Raised from 60 days in 2023."
  ],
  [
   "How many days of paternity leave does the Employment Act give?",
   "7 days",
   "Introduced in 2023 for married fathers."
  ],
  [
   "What's the maximum normal working week under the Employment Act?",
   "45 hours",
   "Cut from 48 hours in 2023."
  ],
  [
   "Which income tax form is for people with business income?",
   "Form B",
   "Salaried employees use Form BE."
  ],
  [
   "Which agency inspects vehicles for roadworthiness and ownership transfers?",
   "Puspakom",
   "The queue is part of the experience."
  ]
 ],
 [
  [
   "Who is the legendary warrior of the Melaka Sultanate?",
   "Hang Tuah",
   "Famous for the saying “Takkan Melayu hilang di dunia”."
  ],
  [
   "Who built the A Famosa fort in Melaka?",
   "The Portuguese",
   "Built after they captured Melaka in 1511. Only a gate survives."
  ],
  [
   "The Malayan Emergency lasted from 1948 to which year?",
   "1960",
   "A long conflict with communist insurgents."
  ],
  [
   "What does “Jalur Gemilang” mean in English?",
   "Stripes of Glory",
   "The name of the Malaysian flag."
  ],
  [
   "Azizulhasni Awang, the “Pocket Rocketman”, competes in which sport?",
   "Track cycling",
   "He won Olympic bronze in 2016 and silver in 2021."
  ]
 ],
 [
  [
   "“Sorry late reply, was driving. Ya can, I pass you the keys tonight” Real Malaysian or AI?",
   "Real Malaysian",
   "Short, a bit clipped, “I pass you”. Real texting."
  ],
  [
   "“As a Malaysian, I find the mamak culture truly fascinating. It's a place where people of all races come together over roti canai and teh tarik.” Real Malaysian or AI?",
   "AI",
   "“As a Malaysian” and an essay tone. Nobody finds their own mamak fascinating."
  ],
  [
   "“This one ah, the ayam goreng must order, the rest so-so only. Parking susah, come early” Real Malaysian or AI?",
   "Real Malaysian",
   "“This one ah”, “so-so only”, “parking susah”. Honest local review."
  ],
  [
   "“Wei your Shopee parcel reach already, I put at the guard house” Real Malaysian or AI?",
   "Real Malaysian",
   "“Reach already” and “guard house”. Real."
  ],
  [
   "“Just a reminder that the pasar malam happens every Saturday, so come down lah, it will be a very fun and exciting experience for the whole family lah!” Real Malaysian or AI?",
   "AI",
   "Advert wording with lah glued on. Real people just say “Saturday got pasar malam”."
  ]
 ]
];

export default set;
