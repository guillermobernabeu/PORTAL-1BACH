// ---- Datos: 30 frases con hueco para escribir uno de los 20 idioms de clase ----
// f: frase con ___ · ok: lo que va en el hueco (la primera es la de la solución) · i: id del idiom (idioms/datos.js)
window.FRASES = [
  { id: "f01", f: "Don't worry, I won't tell anyone about the surprise party. ___.", ok: ["My lips are sealed", "lips are sealed"], i: "d04" },
  { id: "f02", f: "Take an umbrella, ___ outside!", ok: ["it's raining cats and dogs", "it is raining cats and dogs"], i: "d02" },
  { id: "f03", f: "You crashed your dad's car, so now you have to ___ and tell him the truth.", ok: ["face the music"], i: "d03" },
  { id: "f04", f: "My grandma eats fruit every morning because she says \"___\".", ok: ["an apple a day keeps the doctor away", "apple a day keeps the doctor away"], i: "d05" },
  { id: "f05", f: "The exams start next week, so tonight I'm going to ___.", ok: ["hit the books"], i: "d06" },
  { id: "f06", f: "I tried to teach my grandad to use Instagram, but ___.", ok: ["you can't teach an old dog new tricks", "you cannot teach an old dog new tricks", "can't teach an old dog new tricks"], i: "d07" },
  { id: "f07", f: "Everyone in the team is happy now, so ___ by complaining about the coach.", ok: ["don't rock the boat", "do not rock the boat"], i: "d08" },
  { id: "f08", f: "In Japan people take their shoes off at home, so we did the same. ___!", ok: ["When in Rome, do as the Romans do", "when in rome do as the romans do"], i: "d09" },
  { id: "f09", f: "The paella at that restaurant was ___. I've never eaten anything so good.", ok: ["out of this world"], i: "d10" },
  { id: "f10", f: "It's very hard to ___ as an artist.", ok: ["make a living"], i: "d11" },
  { id: "f11", f: "Our new goalkeeper is really ___: he stops every shot.", ok: ["on the ball"], i: "d12" },
  { id: "f12", f: "The thieves were caught and sent to prison. ___.", ok: ["Crime doesn't pay", "crime does not pay"], i: "d13" },
  { id: "f13", f: "Everybody just works for the salary. ___.", ok: ["Money makes the world go round", "money makes the world go around"], i: "d14" },
  { id: "f14", f: "___ and tell me what really happened!", ok: ["Don't beat around the bush", "do not beat around the bush", "don't beat about the bush"], i: "d15" },
  { id: "f15", f: "You've finally finished your project? Well, ___!", ok: ["better late than never"], i: "d16" },
  { id: "f16", f: "I'm exhausted after the match. I'm going to ___.", ok: ["hit the sack", "hit the hay"], i: "d17" },
  { id: "f17", f: "Is that really true, or are you ___?", ok: ["pulling my leg"], i: "d18" },
  { id: "f18", f: "I'm not going out tonight. I'm a bit ___.", ok: ["under the weather"], i: "d19" },
  { id: "f19", f: "You've been very quiet all evening. ___?", ok: ["A penny for your thoughts", "penny for your thoughts"], i: "d20" },
  { id: "f20", f: "My cousin will always help me, because ___.", ok: ["blood is thicker than water"], i: "d01" },
  { id: "f21", f: "Sara didn't come to class today because she was feeling ___.", ok: ["under the weather"], i: "d19" },
  { id: "f22", f: "Stop ___! Just give me the answer.", ok: ["beating around the bush", "beating about the bush"], i: "d15" },
  { id: "f23", f: "My brother is always ___ in class: he never misses a thing.", ok: ["on the ball"], i: "d12" },
  { id: "f24", f: "She ___ by selling her paintings online.", ok: ["makes a living", "made a living"], i: "d11" },
  { id: "f25", f: "I can't go to the party on Friday. I have to ___ for my maths exam.", ok: ["hit the books"], i: "d06" },
  { id: "f26", f: "You lied to the teacher, and now it's time to ___.", ok: ["face the music"], i: "d03" },
  { id: "f27", f: "The storm was terrible last night: ___ for hours.", ok: ["it was raining cats and dogs", "it rained cats and dogs"], i: "d02" },
  { id: "f28", f: "He arrived two hours late to the wedding, but ___.", ok: ["better late than never"], i: "d16" },
  { id: "f29", f: "Don't believe him, he isn't serious. He's just ___.", ok: ["pulling your leg", "pulling my leg", "pulling someone's leg"], i: "d18" },
  { id: "f30", f: "My sister always takes my side in an argument. ___.", ok: ["Blood is thicker than water"], i: "d01" },
];

// 2 = bien · 1 = casi (falta de ortografía) · 0 = mal
window.corrigeFrase = function (resp, fr) {
  const n = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’`]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\bits\b/g, "it is").replace(/\bdont\b/g, "do not").replace(/\bdoesnt\b/g, "does not").replace(/\bcant\b/g, "cannot").replace(/\bcan not\b/g, "cannot").replace(/\s+/g, " ").trim();
  const r = n(resp); if (!r) return 0;
  const ok = fr.ok.map(n);
  if (ok.includes(r)) return 2;
  const tol = (v) => v.length >= 20 ? 3 : v.length >= 10 ? 2 : 1;
  if (ok.some(v => window.lev(v, r) <= tol(v))) return 1;
  return 0;
};
