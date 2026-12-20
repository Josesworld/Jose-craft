// ------------------------------------------------------------------ stage 8: the people of the town and Palm Street (who they are, what they look like, what they say)
// Each person gets seven small pictures in the atlas (rows 24 and up): skin, hair (top and back of the head), face, side of the head, shirt, shirt front and trousers.
// The pictures are painted here by code from the few words in each entry, the body parts are built in 05j_people.js, the rules are there too.
// `at` is where they stand ([x, z] in the world) or { shop: 'name of a building' } to stand inside it, `roam` is how far they wander from there, `size` is [width, height] compared with Jose.
const PEOPLE = [
  // ---- Palm Street (as in the 2D game, number 8 is Lofty's)
  { id: 'lofty', name: 'Lofty', at: [223.5, 87.5], roam: 5, size: [1.05, 1.22], skin: '#8d5524', hair: 'cap', hairC: '#111111', cap: '#2c4a8c', shirt: '#3b4a6b', front: 'hoodie', legs: '#4a4a52',
    lines: ['Alright Jose! Lofty. I keep an eye on Palm Street. Nothing gets past me, I can see over everything.', 'Fancy a shoot-about? Court is right here. Mind the hoop, it only faces one way.', 'Number 8 is mine. The tidiest house on the street. Ask anyone. Ask Mrs Adeyemi.', 'New in town? Sell your harvest at any market stall. Shops love a farmer.'] },
  { id: 'dez', name: 'Big Dez', at: [163.5, 87.5], roam: 3, size: [1.2, 1.06], skin: '#6b4226', hair: 'bald', hairC: '#111111', shirt: '#b32020', front: 'chain', legs: '#b32020',
    lines: ['Big Dez! Number 2. If the bass is rattling your teeth, that is me and Tash.', 'The speakers are bigger than the sofa. Worth it.', 'Tash says turn it down. I say turn it up. We have a system.'] },
  { id: 'tash', name: 'Tash', at: [166.5, 87.5], roam: 3, size: [1, 1], skin: '#c68642', hair: 'long', hairC: '#2a1a10', shirt: '#8a3fc0', front: 'plain', legs: '#2a2a30',
    lines: ['Hi Jose. I am Tash. Dez is louder than me but I am right more often.', 'Number 2 has the best sound on Palm Street. Dez bought it. I chose it.', 'Try the bakery on Main Street. Knead & Seed. Ask nicely.'] },
  { id: 'keith', name: 'Professor Keith', at: [174.5, 87.5], roam: 3, size: [1, 1.04], skin: '#f1c9a0', hair: 'short', hairC: '#cfcfcf', glasses: true, beard: '#cfcfcf', shirt: '#7a5230', front: 'tie', tie: '#2a6a3a', legs: '#5a4a3a',
    lines: ['Professor Keith. Number 3. Every wall in my house is a bookshelf. The sofa is a bookshelf.', 'Did you know a potato is a stem, not a root? Fascinating. Nobody listens.', 'Crops only grow in their own season. A wise farmer plans the whole year.'] },
  { id: 'crumble', name: 'DJ Crumble', at: [201.5, 103.5], roam: 4, size: [1, 1], skin: '#e0ac69', hair: 'short', hairC: '#5a3a1a', phones: true, shirt: '#e87a1e', front: 'logo', legs: '#333338',
    lines: ['DJ Crumble. Number 9. Request a tune, any tune, I will say no but kindly.', 'Candice does the decorating. I do the decks. We never swap.', 'Dusty Fingers on Main Street has the records. I am in there more than at home.'] },
  { id: 'candice', name: 'Candice', at: [204.5, 103.5], roam: 4, size: [1, .98], skin: '#f1c9a0', hair: 'long', hairC: '#d6a53a', shirt: '#f06a6a', front: 'plain', legs: '#2a3a6a',
    lines: ['Hello Jose! Candice, number 9. Yes, the front door is that colour on purpose.', 'DJ Crumble owns four hundred records and zero coasters.', 'Your hat is excellent. Very farmer.'] },
  { id: 'pearl', name: 'Nanna Pearl', at: [198.5, 87.5], roam: 2, size: [.92, .9], skin: '#f5d0b5', hair: 'curls', hairC: '#e6e6e6', shirt: '#a98ad0', front: 'buttons', legs: '#7a5a9a',
    lines: ['Nanna Pearl, dear. Number 4. Have you eaten? You look like you have not eaten.', 'Wipe your feet. Not that you are going in. But in general.', 'Shorty Mo is my grandson. He is small but he is mighty and he does not tidy up.'] },
  { id: 'mo', name: 'Shorty Mo', at: [202.5, 87.5], roam: 3, size: [.78, .74], skin: '#c68642', hair: 'cap', hairC: '#222222', cap: '#e8c53a', shirt: '#f2d03a', front: 'plain', legs: '#2b4a7a',
    lines: ['Shorty Mo! Number 4. Yes I am short. Yes I know. I can still dunk. On the low hoop.', 'Nan makes the best cake. Do not tell the baker.', 'Race you to the court! I will give you a head start. A big one.'] },
  { id: 'biscuit', name: 'MC Biscuit', at: [209.5, 87.5], roam: 3, size: [1, 1], skin: '#8d5524', hair: 'bandana', hairC: '#111111', cap: '#2fa05a', shirt: '#c9a46a', front: 'plain', legs: '#333338',
    lines: ['MC Biscuit in the place, number 5, got a farmer standing in my face.', 'I rhyme at breakfast, I rhyme at tea. Nobody has asked me to stop. Yet.', 'Name a vegetable and I will do you a verse. Not a good verse. A verse.'] },
  { id: 'shanice', name: 'Shanice', at: [152.5, 87.5], roam: 3, size: [1, 1], skin: '#6b4226', hair: 'long', hairC: '#111111', shirt: '#e85a9a', front: 'plain', legs: '#2a3a6a',
    lines: ['Hiya Jose, I am Shanice, number 1, first house on Palm Street. First to say hello too.', 'Welcome to the street. Everyone here is nosy but nice.', 'If you grow flowers, I will buy them. I will not buy the carrots. Sorry.'] },
  { id: 'yvonne', name: 'Yvonne', at: [153.5, 103.5], roam: 3, size: [1, 1], skin: '#c68642', hair: 'long', hairC: '#4a2a12', shirt: '#2fa088', front: 'plain', legs: '#d8d0c0',
    lines: ['Yvonne, number 6. Mind the palm leaves, they come down in the night.', 'I water the front garden twice a day. The street is jealous.', 'The chain-link is not to keep you out. It is to keep the cat in.'] },
  { id: 'spanner', name: 'Spanner', at: [164.5, 103.5], roam: 3, size: [1, 1.04], skin: '#f1c9a0', hair: 'cap', hairC: '#6a3a1a', cap: '#555555', smudge: true, shirt: '#2c4a8c', front: 'overalls', legs: '#2c4a8c',
    lines: ['Spanner. Number 7. If it has an engine I can fix it. If it does not, I can put one in.', 'There is always an engine in my front room. Always. It is a long story.', 'Gasso at the garage is a good lad. He just does not like being found under things.'] },
  { id: 'adeyemi', name: 'Mrs Adeyemi', at: [210.5, 103.5], roam: 2, size: [.98, .98], skin: '#6b4226', hair: 'wrap', hairC: '#111111', cap: '#e8a020', shirt: '#2a8a4a', front: 'pattern', legs: '#2a8a4a',
    lines: ['Good day, Jose. Mrs Adeyemi, number 10. I know everything that happens on this street. Everything.', 'You hung your washing out wrong. I am joking. You do not have washing. I have noticed.', 'The young ones are good children. Loud. But good.'] },
  // ---- the town
  { id: 'gloria', name: 'Reverend Gloria', at: { shop: 'The church', back: 4 }, roam: 1.5, size: [1, 1.02], skin: '#8d5524', hair: 'curls', hairC: '#dddddd', shirt: '#6a2a8a', front: 'collar', legs: '#6a2a8a',
    lines: ['Welcome, Jose. Service is Sunday, nine till eleven. I lead the singing. Not well. With feeling.', 'Yoga is on Mondays in here. Bring a mat. The pews are not mats.', 'Mind the graveyard, it is very peaceful. Do not dig it up. That has come up before.'] },
  { id: 'gasso', name: 'Gasso', at: { shop: 'Gasso garage', back: 3 }, roam: 2, size: [1, 1.02], skin: '#e0ac69', hair: 'cap', hairC: '#3a2a1a', cap: '#c53a1c', smudge: true, shirt: '#e87a1e', front: 'overalls', legs: '#e87a1e',
    lines: ['Gasso. MOT, tyres, fuel. I am not under that car, whatever Spanner told you.', 'Nice boots. Not as nice as a good set of tyres. Nothing is.', 'The lowriders on Palm Street are not mine. I only wish they were.'] },
  { id: 'tony', name: 'Big Tony', at: { shop: "Big Tony's Casino", back: 3 }, roam: 2, size: [1.1, 1.08], skin: '#f1c9a0', hair: 'short', hairC: '#111111', stubble: true, shirt: '#15151a', front: 'tie', tie: '#c02a2a', legs: '#15151a',
    lines: ["Big Tony. Welcome to my casino. Roulette, blackjack, the fruit machine and Skill Ball Bingo.", 'Closed Sunday morning. No reason. Do not ask the reason.', 'There is a market stall by the door if you have got something to sell first.'] },
  { id: 'arnie', name: 'Arnie', at: { shop: 'Shenanigans', back: 3 }, roam: 2, size: [1.12, 1.06], skin: '#f1c9a0', hair: 'short', hairC: '#c8501a', beard: '#c8501a', shirt: '#1e6a3a', front: 'apron', apron: '#e8e0c8', legs: '#333338',
    lines: ['Arnie, landlord of Shenanigans. We are shut Monday and Tuesday so I can eat in peace.', 'I do a lovely pie. I do not do the quiz. The quiz does itself.', 'Fresh farm eggs? Put them on my stall and name your price. Be reasonable.'] },
  { id: 'oli', name: 'Oli', at: { shop: 'The Pump Room gym', back: 3 }, roam: 2, size: [1, 1], skin: '#c68642', hair: 'short', hairC: '#222222', phones: false, shirt: '#2b6ad0', front: 'plain', legs: '#2b6ad0',
    lines: ['Oli. I run the Pump Room. Open twenty-three hours a day.', 'We shut four till five so I can mop. Do not fight me on it.', 'Farming is basically free gym. You are already half way to fit.'] },
  { id: 'chin', name: 'Iron Chin', at: { shop: 'The Iron Chin', back: 3 }, roam: 1.5, size: [1.15, 1.14], skin: '#8d5524', hair: 'bald', hairC: '#111111', beard: '#111111', shirt: '#6a4a2a', front: 'apron', apron: '#2b2b30', legs: '#333338',
    lines: ['Iron Chin. Blacksmith. Open Tuesday, Thursday and Saturday. Do not mention the shoulder.', 'The furnaces are at the back. Bring ore. Leave with something shiny.', 'I said do not mention the shoulder. You did not. That is why I like you.'] },
  { id: 'bea', name: 'Bea', at: { shop: 'Knead & Seed', back: 3 }, roam: 1.5, size: [1, .98], skin: '#f5d0b5', hair: 'cap', hairC: '#8a5a2a', cap: '#f4f4f4', shirt: '#f4f0e8', front: 'apron', apron: '#c9894a', legs: '#555555',
    lines: ['Bea. I bake the bread and I sell the seeds. Wipe your feet.', 'Closed Wednesday and Sunday. The dough needs its rest, and so do I.', 'Grow the right crop for the season and everyone eats well.'] },
  { id: 'barista', name: 'The barista', at: { shop: 'Ground & Pound', back: 3 }, roam: 1.5, size: [1, 1], skin: '#e0ac69', hair: 'short', hairC: '#222222', glasses: true, beard: '#222222', shirt: '#3a2418', front: 'apron', apron: '#c9894a', legs: '#222222',
    lines: ['Coffee and cake. Closed Wednesday and Thursday.', 'My name? No. The barista does not give his name.', 'Flat white, one sugar, no questions. That is the deal.'] },
  { id: 'kingsley', name: 'Mr Kingsley', at: { shop: 'The Bank of Kingsley', back: 5 }, roam: 1.5, size: [1, 1.03], skin: '#f1c9a0', hair: 'short', hairC: '#aaaaaa', glasses: true, shirt: '#0f2f57', front: 'tie', tie: '#d6b04a', legs: '#0f2f57',
    lines: ['Mr Kingsley. The Bank of Kingsley. Your money is safe. That is a slogan, not a promise.', 'The vault is the row of chests at the back. It is very secure. Nobody has ever checked.', 'Open Monday to Friday. I will see you on Monday. Or I will not.'] },
  { id: 'dusty', name: 'Dusty', at: { shop: 'Dusty Fingers Records', back: 3 }, roam: 1.5, size: [1, 1], skin: '#c68642', hair: 'long', hairC: '#3a1a50', phones: true, shirt: '#2a1a40', front: 'logo', legs: '#333338',
    lines: ['Dusty. Dusty Fingers Records. Vinyl, tape and one very scratched copy of something.', 'Everything in here is exactly the right amount of dusty.', 'DJ Crumble comes in every day. He never buys. He just touches.'] },
];
// ---- the pictures
const PEOPLE_PARTS = ['skin', 'hair', 'face', 'side', 'shirt', 'front', 'legs'];
PEOPLE.forEach((p, i) => PEOPLE_PARTS.forEach((k, j) => { const n = i * PEOPLE_PARTS.length + j; T['p_' + p.id + '_' + k] = [n % AT, 24 + Math.floor(n / AT)]; }));
const rectP = (px, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(x, y, c); };
const FRONTS = {
  plain: () => {},
  hoodie: (px, c) => { rectP(px, 3, 9, 12, 13, c3(c, -22)); rectP(px, 6, 1, 6, 5, '#e4e4e4'); rectP(px, 9, 1, 9, 5, '#e4e4e4'); },
  chain: px => { for (let i = 0; i < 8; i++) { const x = 4 + i, y = 1 + Math.round(Math.sin(i / 7 * Math.PI) * 3); px(x, y, '#ffd23f'); px(x, y + 1, '#d8a820'); } rectP(px, 7, 5, 8, 6, '#ffd23f'); },
  tie: (px, c, p) => { rectP(px, 5, 0, 10, 1, '#f4f4f4'); rectP(px, 7, 1, 8, 10, p.tie || '#c02a2a'); },
  apron: (px, c, p) => { const a = hex(p.apron || '#f4f0e4'); rectP(px, 3, 3, 12, 15, a); rectP(px, 3, 3, 12, 3, c3(a, -24)); },
  overalls: (px, c, p) => { const l = hex(p.legs); rectP(px, 4, 6, 11, 15, l); rectP(px, 4, 0, 5, 6, l); rectP(px, 10, 0, 11, 6, l); px(5, 7, '#ffd23f'); px(10, 7, '#ffd23f'); rectP(px, 6, 10, 9, 12, c3(l, -22)); },
  buttons: px => { for (const y of [3, 7, 11]) rectP(px, 7, y, 8, y, '#f4f4f4'); },
  logo: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) if (Math.hypot(x - 7.5, y - 7.5) < 3.4) px(x, y, '#f4f4f4'); },
  collar: px => { for (let i = 0; i < 5; i++) rectP(px, 5 + i, i, 10 - i, i, '#f4f4f4'); },
  pattern: px => { for (let y = 0; y < TS; y += 3) for (let x = (y % 6 ? 1 : 3); x < TS; x += 4) rectP(px, x, y, x + 1, y, '#ffd23f'); },
};
function paintPerson(p) {
  const t = k => 'p_' + p.id + '_' + k, skin = hex(p.skin), dark = c3(skin, -26), hairC = hex(p.hairC || '#222222'), shirt = hex(p.shirt), nz = (r, c) => c3(c, Math.round((r() - .5) * 8));
  const capC = p.cap ? hex(p.cap) : null, style = p.hair;
  const headTop = style === 'bald' ? skin : (style === 'cap' || style === 'wrap') ? capC : hairC;
  paint(t('skin'), (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, nz(r, skin)); });
  paint(t('hair'), (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, nz(r, headTop)); if (style === 'wrap') for (let y = 2; y < TS; y += 5) rectP(px, 0, y, 15, y, '#ffd23f'); });
  paint(t('face'), (px, r) => {
    rectP(px, 0, 0, 15, 15, skin);
    if (style === 'short') { rectP(px, 0, 0, 15, 2, hairC); rectP(px, 0, 3, 1, 5, hairC); rectP(px, 14, 3, 15, 5, hairC); }
    else if (style === 'long') { rectP(px, 0, 0, 15, 2, hairC); rectP(px, 0, 3, 2, 15, hairC); rectP(px, 13, 3, 15, 15, hairC); }
    else if (style === 'curls') { rectP(px, 0, 0, 15, 3, hairC); for (let x = 0; x < 16; x += 2) px(x, 4, hairC); rectP(px, 0, 3, 1, 8, hairC); rectP(px, 14, 3, 15, 8, hairC); }
    else if (style === 'cap') { rectP(px, 0, 0, 15, 3, capC); rectP(px, 0, 4, 15, 4, c3(capC, -40)); rectP(px, 0, 5, 1, 7, hairC); rectP(px, 14, 5, 15, 7, hairC); }
    else if (style === 'wrap') { rectP(px, 0, 0, 15, 5, capC); rectP(px, 0, 3, 15, 3, '#ffd23f'); rectP(px, 0, 6, 2, 8, capC); rectP(px, 13, 6, 15, 8, capC); }
    else if (style === 'bandana') { rectP(px, 0, 0, 15, 1, hairC); rectP(px, 0, 2, 15, 4, capC); rectP(px, 0, 5, 1, 6, hairC); rectP(px, 14, 5, 15, 6, hairC); for (let x = 1; x < 16; x += 4) px(x, 3, '#f4f4f4'); }
    if (p.phones) { rectP(px, 0, 5, 1, 10, '#2a2a2a'); rectP(px, 14, 5, 15, 10, '#2a2a2a'); }
    rectP(px, 4, 6, 6, 6, hairC); rectP(px, 9, 6, 11, 6, hairC);                                                  // brows
    rectP(px, 4, 7, 6, 8, '#fafafa'); rectP(px, 9, 7, 11, 8, '#fafafa'); rectP(px, 5, 7, 6, 8, '#1a1a22'); rectP(px, 9, 7, 10, 8, '#1a1a22');   // eyes
    rectP(px, 7, 9, 8, 10, dark);                                                                                 // nose
    if (p.glasses) { for (const [a, b] of [[3, 7], [8, 12]]) { rectP(px, a, 6, b, 6, '#2a2a30'); rectP(px, a, 9, b, 9, '#2a2a30'); px(a, 7, '#2a2a30'); px(a, 8, '#2a2a30'); px(b, 7, '#2a2a30'); px(b, 8, '#2a2a30'); } rectP(px, 7, 7, 8, 7, '#2a2a30'); }
    if (p.beard) { const bc = hex(p.beard); rectP(px, 2, 11, 13, 15, bc); rectP(px, 0, 9, 1, 15, bc); rectP(px, 14, 9, 15, 15, bc); }
    if (p.stubble) for (let y = 10; y < TS; y++) for (let x = 2; x < 14; x++) if (r() < .35) px(x, y, c3(skin, -44));
    rectP(px, 6, 12, 9, 12, p.beard ? '#6a2a2a' : '#9a3a3a'); if (!p.beard) { px(5, 11, '#9a3a3a'); px(10, 11, '#9a3a3a'); }                  // mouth, a bit of a smile
    if (p.smudge) { rectP(px, 11, 10, 13, 11, c3(skin, -70)); }
  });
  paint(t('side'), (px, r) => {
    rectP(px, 0, 0, 15, 15, skin); rectP(px, 6, 7, 9, 9, dark);
    if (style === 'short' || style === 'curls' || style === 'bandana') rectP(px, 0, 0, 15, 3, hairC);
    else if (style === 'long') rectP(px, 0, 0, 15, 15, hairC);
    else if (style === 'cap') rectP(px, 0, 0, 15, 3, capC);
    else if (style === 'wrap') rectP(px, 0, 0, 15, 6, capC);
    if (style === 'bandana') rectP(px, 0, 2, 15, 4, capC);
    if (p.phones) rectP(px, 5, 6, 10, 10, '#2a2a2a');
    if (p.beard) rectP(px, 0, 10, 15, 15, hex(p.beard));
  });
  paint(t('shirt'), (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, nz(r, shirt)); });
  paint(t('front'), (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, nz(r, shirt)); (FRONTS[p.front] || FRONTS.plain)(px, shirt, p); });
  paint(t('legs'), (px, r) => { const l = hex(p.legs); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, nz(r, y > 13 ? c3(l, -40) : l)); if (p.smudge) rectP(px, 3, 5, 5, 6, c3(l, -50)); });
}
PEOPLE.forEach(paintPerson);
