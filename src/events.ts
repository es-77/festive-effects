import type { ArtName } from './art';
import type { DateRange, FestiveEvent, Motion, ParticleKind, Particles } from './types';

const P = (kind: ParticleKind, motion: Motion, count: number, size: [number, number], speed: [number, number], colors: string[], opacity = 0.9): Particles =>
  ({ kind, motion, count, size, speed, colors, opacity });
const GOLD = ['#e8b93f', '#f3d37c'];
/** Pink, yellow, green, blue, purple and orange. */
const GULAL = ['#f0257f', '#f7bd00', '#2fb457', '#1e8fe6', '#9446d6', '#ff7a1a'];
const twinkle = (count: number, colors = GOLD, opacity = 0.85) => P('sparkle', 'twinkle', count, [4, 11], [0, 0], colors, opacity);
type Look = { solemn?: boolean; snow?: boolean; particles?: Particles[]; hang?: ArtName[]; left?: ArtName[]; right?: ArtName[]; row?: ArtName; bursts?: FestiveEvent['bursts']; battle?: boolean };
const E = (religion: string, id: string, name: string, greeting: string, dates: DateRange[], look: Look): FestiveEvent => ({ id, name, religion, greeting, dates, ...look });

export const SNOW: Particles[] = [P('soft', 'snow', 210, [1.8, 7.5], [16, 52], ['white'], 0.95)];

/** 'MM-DD' repeats every year. Full dates apply to that year only. */
export const builtInEvents: FestiveEvent[] = [
 E('christian', 'epiphany', 'Epiphany', 'Happy Epiphany', ['01-06'], {particles:[twinkle(46)],hang:['guideStar','star','star']}),
 E('christian', 'orthodox-christmas', 'Orthodox Christmas', 'Christ is born', ['01-07'], {snow: true,particles:[twinkle(10)],hang:['star8','baubleBlue','bell'],left:['fir'],right:['candle','fir']}),
 E('christian', 'ash-wednesday', 'Ash Wednesday', 'A quiet start to Lent', ['2027-02-10'], {solemn: true,particles:[P('soft','fall',16,[1.5,3.5],[8,18],['#8b9296'],.45)]}),
 E('christian', 'maundy-thursday', 'Maundy Thursday', 'An evening of remembrance', ['2027-03-25'], {solemn: true,left:['candle']}),
 E('christian', 'good-friday', 'Good Friday', 'A day of reflection', ['2027-03-26'], {solemn: true,left:['candleWhite']}),
 E('christian', 'easter', 'Easter', 'Happy Easter', ['2027-03-28'], {particles:[P('petal','fall',42,[5,10],[22,44],['#f2a9bb','#f7d6dd','#f3d67c'])],left:['grassEggs'],right:['lily','grassEggs'],hang:['egg','eggBlue','eggYellow']}),
 E('christian', 'orthodox-easter', 'Orthodox Easter', 'Christ is risen', ['2027-05-02'], {particles:[P('petal','fall',26,[5,9],[20,40],['#c94a50','#f0cf83']),twinkle(12)],left:['redEggs'],right:['candleRed','candle'],hang:['eggRed','star8']}),
 E('christian', 'ascension', 'Ascension', 'Blessed Ascension Day', ['2027-05-06'], {particles:[P('soft','rise',50,[2,5],[18,42],['#f0cd72','white'],.8)],hang:['star8','star']}),
 E('christian', 'pentecost', 'Pentecost', 'Happy Pentecost', ['2027-05-16'], {particles:[P('ember','rise',36,[5,10],[24,50],['#e4572e','#f08c2e'],.85)],hang:['dove']}),
 E('christian', 'christmas', 'Christmas', 'Merry Christmas', ['12-25'], {snow: true,hang:['bauble','star','baubleGreen'],left:['fir'],right:['fir']}),

 E('hindu', 'makar-sankranti', 'Makar Sankranti / Pongal', 'Happy Makar Sankranti and Pongal', ['2027-01-15'], {particles:[P('paper','fall',22,[3,6],[24,44],['#e2543f','#f3b63f','#2f7fb8','#2f9366'])],hang:['kite','kiteBlue','kiteGreen'],left:['pongal']}),
 E('hindu', 'vasant-panchami', 'Vasant Panchami', 'Happy Vasant Panchami', ['2027-02-11'], {particles:[P('petal','fall',46,[4,9],[20,42],['#f2c522','#f7dc6a'])],left:['mustard'],right:['mustard'],hang:['marigolds']}),
 E('hindu', 'maha-shivaratri', 'Maha Shivaratri', 'Blessed Maha Shivaratri', ['2027-03-06'], {particles:[twinkle(34,['#a9c1e8','#e8d9a8']),P('leaf','fall',9,[7,11],[14,26],['#4d8c50'])],hang:['crescent','bilva'],left:['diya'],right:['diya']}),
 E('hindu', 'holi', 'Holi', 'Happy Holi', [['2027-03-22', '2027-03-23']], {bursts:'colour',particles:[P('puff','drift',8,[45,115],[8,22],GULAL,.4),P('teardrop','rain',34,[6,11],[34,82],GULAL)],left:['colourBowls'],right:['colourBowls']}),
 E('hindu', 'ram-navami', 'Ram Navami', 'Happy Ram Navami', ['2027-04-15'], {particles:[P('petal','fall',42,[5,9],[22,42],['#f08a1c','#f5b52e'])],hang:['marigolds','marigolds'],left:['lotus'],right:['diya']}),
 E('hindu', 'hanuman-jayanti', 'Hanuman Jayanti', 'Happy Hanuman Jayanti', ['2027-04-20'], {particles:[P('petal','fall',34,[4,8],[22,42],['#e5532d','#f08a1c'])],left:['flag'],right:['flag'],hang:['marigolds']}),
 E('hindu', 'janmashtami', 'Janmashtami', 'Happy Janmashtami', ['2027-08-25'], {particles:[twinkle(22,['#e8c55a','#58b3b6']),P('petal','fall',18,[5,9],[18,36],['#e58aaa','#2f8a62'])],hang:['feather','marigolds'],left:['flute'],right:['lotus']}),
 E('hindu', 'navaratri', 'Navaratri begins', 'Happy Navaratri', ['2027-09-30'], {particles:[P('paper','fall',36,[3,6],[24,48],['#c93d59','#f0b52e','#2d8b84','#8353a6'])],hang:['marigolds','marigolds'],left:['dandiya'],right:['diya']}),
 E('hindu', 'diwali', 'Diwali', 'Happy Diwali', ['2027-10-29'], {bursts:'fireworks',particles:[P('marigold','fall',34,[6,11],[24,52],['#ffc62e','#f5a800','#ff8a1f','#ee6a10']),P('soft','fall',36,[1.2,2.8],[14,34],['#f3a63c','#f7d27a']),twinkle(16,['#f0b53e','#f7dc8a','#ee8a45'])],row:'diya',hang:['marigolds','marigolds']}),

 E('jewish', 'tu-bishvat', 'Tu BiShvat', 'Happy Tu BiShvat', [['2027-01-22', '2027-01-23']], {particles:[P('flower','fall',26,[6,10],[18,34],['#f3b9c9','#f8dbe3'])],hang:['blossom'],left:['sapling'],right:['sapling']}),
 E('jewish', 'purim', 'Purim', 'Chag Purim sameach', [['2027-03-22', '2027-03-23']], {particles:[P('paper','fall',54,[3,7],[34,70],['#7d4aa0','#f1c84d','#e58a35','#3a9a9e'])],left:['mask'],right:['gragger'],hang:['star','star']}),
 E('jewish', 'passover', 'Passover', 'Chag Pesach sameach', [['2027-04-21', '2027-04-29']], {particles:[P('flower','fall',18,[5,9],[16,32],['#f3cfd8','#dfe8f3']),twinkle(10)],left:['matzah'],right:['cup']}),
 E('jewish', 'shavuot', 'Shavuot', 'Chag Shavuot sameach', [['2027-06-10', '2027-06-12']], {particles:[P('flower','fall',26,[5,10],[18,36],['#f3b9c9','#b9a6df','#f0d77c']),P('leaf','fall',10,[5,8],[18,32],['#5b9a55'])],left:['wheat'],right:['wheat']}),
 E('jewish', 'rosh-hashanah', 'Rosh Hashanah', 'Shanah tovah', [['2027-10-01', '2027-10-03']], {particles:[twinkle(20),P('soft','fall',24,[2,4],[14,28],['#e9a82e'],.8)],left:['apple','honey'],right:['pomegranate','shofar']}),
 E('jewish', 'yom-kippur', 'Yom Kippur', 'Gmar chatimah tovah', [['2027-10-10', '2027-10-11']], {solemn: true,left:['candleWhite']}),
 E('jewish', 'sukkot', 'Sukkot', 'Chag Sukkot sameach', [['2027-10-15', '2027-10-22']], {particles:[P('leaf','fall',30,[6,11],[20,40],['#5b9a55','#c58c34','#8aa84f'])],hang:['etrog','grapes','pomegranate'],left:['lulav'],right:['etrog']}),
 E('jewish', 'shemini-atzeret', 'Shemini Atzeret', 'Chag sameach', [['2027-10-22', '2027-10-24']], {particles:[P('drop','rain',46,[7,14],[190,300],['#7fa9cf'],.6)],left:['wheat']}),
 E('jewish', 'simchat-torah', 'Simchat Torah', 'Chag Simchat Torah sameach', [['2027-10-23', '2027-10-24']], {particles:[P('star','fall',26,[4,8],[24,46],['#3f74b5','#e8b93f','#c8504f'])],left:['scroll'],right:['paperFlag','apple']}),
 E('jewish', 'hanukkah', 'Hanukkah', 'Chag Hanukkah sameach', [['2027-12-24', '2028-01-01']], {particles:[twinkle(26,['#7faee0','#f0cf74'])],left:['menorah']}),

 E('muslim', 'ramadan', 'Ramadan begins', 'Ramadan Mubarak', ['2027-02-08'], {particles:[twinkle(36)],hang:['lanternTeal','crescent','lanternBlue']}),
 E('muslim', 'laylat-al-qadr', 'Laylat al-Qadr', 'A blessed night of prayer', ['2027-03-05'], {particles:[twinkle(54,['#cfdcf2','#f0d78e'],.75)],hang:['crescent','star8']}),
 E('muslim', 'eid-al-fitr', 'Eid al-Fitr', 'Eid Mubarak', ['2027-03-10'], {particles:[P('star','fall',26,[4,8],[20,42],GOLD),P('paper','fall',28,[3,6],[26,50],['#17776f','#e5b64c','#84406f'])],hang:['lanternTeal','crescent','lanternPlum']}),
 E('muslim', 'eid-al-adha', 'Eid al-Adha', 'Eid al-Adha Mubarak', ['2027-05-17'], {particles:[twinkle(24),P('star','fall',18,[4,8],[18,36],['#e5b64c','#5fa79c'])],hang:['lanternBlue','crescent','star8']}),
 E('muslim', 'islamic-new-year', 'Islamic New Year', 'A peaceful new year', ['2027-06-06'], {particles:[twinkle(26)],hang:['crescent','star8']}),
 E('muslim', 'ashura', 'Ashura', 'A day of remembrance', ['2027-06-15'], {solemn: true}),
 E('muslim', 'mawlid', 'Mawlid', 'Blessed Mawlid', [['2027-08-14', '2027-08-15']], {particles:[twinkle(28,['#e8c55a','#7cbf9a'])],hang:['lanternTeal','star8','crescent']}),
 E('secular', 'new-year', 'New Year', 'Happy New Year', [['12-31', '01-01']], {battle:true,bursts:'fireworks',particles:[twinkle(30),P('soft','fall',30,[1.2,2.8],[14,34],['#f3d37c','#b4c4de'])],hang:['star','star8']}),
];
