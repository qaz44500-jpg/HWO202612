'use strict';
/* =========================================================
   constants  (SVG 도안 비율 기준)
   ========================================================= */
/* 종이 좌상단 서명 (img/hwo_signature.svg 내용을 그대로 옮김: 웹폰트를 쓰려고 인라인으로 삽입)
   높이 56px(기존의 2배), 종이 위에서 서명 세로 크기의 2배(112px) 아래에 배치.
   서명 바로 아래 줄(RULE_LINE)에 "-" 줄이 미리 그어져 있고, 첫 타자 줄은 TOP
   (TOP은 서명이 필사문구창에 가리지 않고 다 보이도록 RULE_LINE보다 2줄 아래) */
const SIG_H=56, SIG_TOP=SIG_H*2, SIG_W=SIG_H*387.07/43.4;
const CW=12, LH=28, FS=19.5, COLS=66, ML=40, PAPER_W=883, PW_H=414, LINE_GAP=40; // 필사 폰트 = 기존 26px의 75%
const RULE_LINE=Math.ceil((SIG_TOP+SIG_H)/LH), TOP=RULE_LINE+2;
const SIG_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 387.07 43.4" width="'+SIG_W.toFixed(1)+'" height="'+SIG_H+'">'+
  '<defs><linearGradient id="sigGrad" x1=".71" y1="18.25" x2="37.22" y2="18.25" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ef7c00"/><stop offset="1" stop-color="#eb6100"/></linearGradient></defs>'+
  '<text transform="translate(66.01 32.4)" fill="#231815" font-family="\'Big Shoulders Display\',\'Arial Narrow\',Impact,sans-serif" font-size="36" font-weight="800" letter-spacing="3.6">HAND WORK ORANGE</text>'+
  '<circle fill="url(#sigGrad)" cx="18.97" cy="18.25" r="18.25"/>'+
  '<path fill="#633e22" d="M17.79,4.74q-1.71.48-3.41.96.47-1.33.94-2.65c.11-.31-.07-.53-.31-.6-.22-.12-.5-.09-.63.2q-.74,1.59-1.48,3.17l-4.35.36c-.65.06-.67,1.06,0,1.04q1.6-.03,3.19-.06-.95.98-1.9,1.96c-.47.48.23,1.17.73.73q1.28-1.12,2.55-2.24.51,1.19,1.02,2.37c.23.54,1.14.16.95-.4q-.44-1.23-.88-2.47,1.93-.68,3.85-1.37C18.68,5.52,18.44,4.56,17.79,4.74Z"/>'+
  '<path fill="#633e22" d="M33.56,7.29q1-2.37,2.01-4.75.14-.34.29-.68c.15-.35-.15-.66-.51-.51q-2.4,1.03-4.81,2.05-.31.13-.61.26C31.3,4.69,32.53,5.92,33.56,7.29Z"/>'+
  '<path fill="#633e22" d="M4.43,36.23s-.44.34-2.62-1.84C-.34,32.24.02,31.82.02,31.82l6.63-6.62s1.29-1.13,3.51,1.09c1.98,1.98.9,3.31.9,3.31L4.43,36.23Z"/>'+
  '</svg>';
const RCW=CW, BAR_PAPER_X=45, SLOTS=26;
const FONT='"Share Tech Mono","Nanum Gothic Coding","Courier New",monospace';
const FONT_LINK='<link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Nanum+Gothic+Coding:wght@400;700&family=Big+Shoulders+Display:wght@800&display=swap" rel="stylesheet">';
const STORE_KEY='copyist.records.v1';
const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isWide=ch=>/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(ch);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=(n,l)=>String(n).padStart(l,'0');

/* =========================================================
   passages (public domain)
   page: 판본마다 쪽수가 달라 장(章)·수록 작품 단위로 표기
   ========================================================= */
const PASSAGES=[
  {lang:'ko',title:'하늘과 바람과 별과 시 (1948)',author:'윤동주',page:'「서시」',
   t:'죽는 날까지 하늘을 우러러\n한 점 부끄럼이 없기를,\n잎새에 이는 바람에도\n나는 괴로워했다.\n별을 노래하는 마음으로\n모든 죽어가는 것을 사랑해야지\n그리고 나한테 주어진 길을\n걸어가야겠다.\n\n오늘 밤에도 별이 바람에 스치운다.'},
  {lang:'ko',title:'하늘과 바람과 별과 시 (1948)',author:'윤동주',page:'「별 헤는 밤」',
   t:'계절이 지나가는 하늘에는\n가을로 가득 차 있습니다.\n\n나는 아무 걱정도 없이\n가을 속의 별들을 다 헤일 듯합니다.'},
  {lang:'ko',title:'하늘과 바람과 별과 시 (1948)',author:'윤동주',page:'「새로운 길」',
   t:'내를 건너서 숲으로\n고개를 넘어서 마을로\n\n어제도 가고 오늘도 갈\n나의 길 새로운 길'},
  {lang:'ko',title:'진달래꽃 (1925)',author:'김소월',page:'「진달래꽃」',
   t:'나 보기가 역겨워\n가실 때에는\n말없이 고이 보내 드리우리다\n\n영변에 약산\n진달래꽃\n아름 따다 가실 길에 뿌리우리다\n\n가시는 걸음걸음\n놓인 그 꽃을\n사뿐히 즈려밟고 가시옵소서\n\n나 보기가 역겨워\n가실 때에는\n죽어도 아니 눈물 흘리우리다'},
  {lang:'ko',title:'진달래꽃 (1925)',author:'김소월',page:'「산유화」',
   t:'산에는 꽃 피네\n꽃이 피네\n갈 봄 여름 없이\n꽃이 피네\n\n산에\n산에\n피는 꽃은\n저만치 혼자서 피어 있네'},
  {lang:'ko',title:'님의 침묵 (1926)',author:'한용운',page:'「님의 침묵」',
   t:'님은 갔습니다. 아아, 사랑하는 나의 님은 갔습니다.\n푸른 산빛을 깨치고 단풍나무 숲을 향하여 난 작은 길을 걸어서, 차마 떨치고 갔습니다.\n황금의 꽃같이 굳고 빛나던 옛 맹세는 차디찬 티끌이 되어서 한숨의 미풍에 날아갔습니다.'},
  {lang:'ko',title:'날개 (1936)',author:'이상',page:'첫 단락',
   t:"'박제가 되어 버린 천재'를 아시오? 나는 유쾌하오. 이런 때 연애까지가 유쾌하오."},
  {lang:'ko',title:'메밀꽃 필 무렵 (1936)',author:'이효석',page:'달밤 장면',
   t:'길은 지금 긴 산허리에 걸려 있다. 밤중을 지난 무렵인지 죽은 듯이 고요한 속에서 짐승 같은 달의 숨소리가 손에 잡힐 듯이 들리며, 콩포기와 옥수수 잎새가 한층 달에 푸르게 젖었다. 산허리는 온통 메밀밭이어서 피기 시작한 꽃이 소금을 뿌린 듯이 흐뭇한 달빛에 숨이 막힐 지경이다.'},
  {lang:'ko',title:'운수 좋은 날 (1924)',author:'현진건',page:'첫 문장',
   t:'새침하게 흐린 품이 눈이 올 듯하더니 눈은 아니 오고 얼다가 만 비가 추적추적 내리는 날이었다.'},
  {lang:'ko',title:'동백꽃 (1936)',author:'김유정',page:'첫 단락',
   t:'오늘도 또 우리 수탉이 막 쫓기었다. 내가 점심을 먹고 나무를 하러 갈 양으로 나올 때이었다.'},

  {lang:'en',title:'Pride and Prejudice',author:'Jane Austen',page:'Chapter 1',
   t:'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.'},
  {lang:'en',title:'A Tale of Two Cities',author:'Charles Dickens',page:'Book 1, Chapter 1',
   t:'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair.'},
  {lang:'en',title:'Moby-Dick',author:'Herman Melville',page:'Chapter 1',
   t:'Call me Ishmael. Some years ago--never mind how long precisely--having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.'},
  {lang:'en',title:'Anna Karenina',author:'Leo Tolstoy (tr. C. Garnett)',page:'Part 1, Chapter 1',
   t:"Happy families are all alike; every unhappy family is unhappy in its own way. Everything was in confusion in the Oblonskys' house."},
  {lang:'en',title:'The Great Gatsby',author:'F. Scott Fitzgerald',page:'Chapter 1',
   t:'In my younger and more vulnerable years my father gave me some advice that I\'ve been turning over in my mind ever since. "Whenever you feel like criticizing any one," he told me, "just remember that all the people in this world haven\'t had the advantages that you\'ve had."'},
  {lang:'en',title:'The Great Gatsby',author:'F. Scott Fitzgerald',page:'Chapter 9',
   t:'So we beat on, boats against the current, borne back ceaselessly into the past.'},
  {lang:'en',title:"Alice's Adventures in Wonderland",author:'Lewis Carroll',page:'Chapter 1',
   t:'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?"'},
  {lang:'en',title:'Walden',author:'Henry David Thoreau',page:'Chapter 2',
   t:'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.'},
  {lang:'en',title:'Frankenstein',author:'Mary Shelley',page:'Letter 1',
   t:'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings. I arrived here yesterday, and my first task is to assure my dear sister of my welfare and increasing confidence in the success of my undertaking.'},
  {lang:'en',title:'Peter Pan',author:'J. M. Barrie',page:'Chapter 1',
   t:'All children, except one, grow up. They soon know that they will grow up, and the way Wendy knew was this.'},
  {lang:'en',title:'Jane Eyre',author:'Charlotte Bronte',page:'Chapter 1',
   t:'There was no possibility of taking a walk that day. We had been wandering, indeed, in the leafless shrubbery an hour in the morning; but since dinner (Mrs. Reed, when there was no company, dined early) the cold winter wind had brought with it clouds so sombre, and a rain so penetrating, that further out-door exercise was now out of the question.'}
];
/* ---------- 문학작품 명대사 (퍼블릭 도메인) : [언어, 문구, 작품, 저자, 위치] ---------- */
const LINES_LIT=[
  ["en","To be, or not to be, that is the question.","Hamlet","William Shakespeare","Act 3, Scene 1"],
  ["en","This above all: to thine own self be true.","Hamlet","William Shakespeare","Act 1, Scene 3"],
  ["en","There are more things in heaven and earth, Horatio,\nThan are dreamt of in your philosophy.","Hamlet","William Shakespeare","Act 1, Scene 5"],
  ["en","What's in a name? That which we call a rose\nBy any other name would smell as sweet.","Romeo and Juliet","William Shakespeare","Act 2, Scene 2"],
  ["en","Life's but a walking shadow, a poor player\nThat struts and frets his hour upon the stage\nAnd then is heard no more.","Macbeth","William Shakespeare","Act 5, Scene 5"],
  ["en","All the world's a stage,\nAnd all the men and women merely players.","As You Like It","William Shakespeare","Act 2, Scene 7"],
  ["en","The fault, dear Brutus, is not in our stars,\nBut in ourselves, that we are underlings.","Julius Caesar","William Shakespeare","Act 1, Scene 2"],
  ["en","We are such stuff\nAs dreams are made on, and our little life\nIs rounded with a sleep.","The Tempest","William Shakespeare","Act 4, Scene 1"],
  ["en","The course of true love never did run smooth.","A Midsummer Night's Dream","William Shakespeare","Act 1, Scene 1"],
  ["en","If music be the food of love, play on.","Twelfth Night","William Shakespeare","Act 1, Scene 1"],
  ["en","I will honour Christmas in my heart, and try to keep it all the year.","A Christmas Carol","Charles Dickens","Stave 4"],
  ["en","It is a far, far better thing that I do, than I have ever done; it is a far, far better rest that I go to than I have ever known.","A Tale of Two Cities","Charles Dickens","Book 3, Chapter 15"],
  ["en","I am no bird; and no net ensnares me: I am a free human being with an independent will.","Jane Eyre","Charlotte Bronte","Chapter 23"],
  ["en","Whatever our souls are made of, his and mine are the same.","Wuthering Heights","Emily Bronte","Chapter 9"],
  ["en","Beware; for I am fearless, and therefore powerful.","Frankenstein","Mary Shelley","Chapter 20"],
  ["en","From hell's heart I stab at thee; for hate's sake I spit my last breath at thee.","Moby-Dick","Herman Melville","Chapter 135"],
  ["en","\"Curiouser and curiouser!\" cried Alice.","Alice's Adventures in Wonderland","Lewis Carroll","Chapter 2"],
  ["en","Who in the world am I? Ah, that's the great puzzle!","Alice's Adventures in Wonderland","Lewis Carroll","Chapter 2"],
  ["en","To die will be an awfully big adventure.","Peter Pan","J. M. Barrie","Chapter 8"],
  ["en","I hope she'll be a fool--that's the best thing a girl can be in this world, a beautiful little fool.","The Great Gatsby","F. Scott Fitzgerald","Chapter 1"],
  ["en","I could easily forgive his pride, if he had not mortified mine.","Pride and Prejudice","Jane Austen","Chapter 5"],
  ["en","In vain have I struggled. It will not do. My feelings will not be repressed. You must allow me to tell you how ardently I admire and love you.","Pride and Prejudice","Jane Austen","Chapter 34"],
  ["en","The only way to get rid of a temptation is to yield to it.","The Picture of Dorian Gray","Oscar Wilde","Chapter 2"],
  ["en","There is only one thing in the world worse than being talked about, and that is not being talked about.","The Picture of Dorian Gray","Oscar Wilde","Chapter 1"],
  ["en","The truth is rarely pure and never simple.","The Importance of Being Earnest","Oscar Wilde","Act 1"],
  ["en","\"Hope\" is the thing with feathers--\nThat perches in the soul--\nAnd sings the tune without the words--\nAnd never stops--at all--","Poems","Emily Dickinson","Poem 254"],
  ["en","Two roads diverged in a wood, and I--\nI took the one less traveled by,\nAnd that has made all the difference.","Mountain Interval (1916)","Robert Frost","The Road Not Taken"],
  ["en","The woods are lovely, dark and deep,\nBut I have promises to keep,\nAnd miles to go before I sleep.","New Hampshire (1923)","Robert Frost","Stopping by Woods on a Snowy Evening"],
  ["en","A thing of beauty is a joy for ever:\nIts loveliness increases; it will never\nPass into nothingness.","Endymion","John Keats","Book 1"],
  ["en","\"Beauty is truth, truth beauty,\"--that is all\nYe know on earth, and all ye need to know.","Ode on a Grecian Urn","John Keats","Stanza 5"],
  ["en","My name is Ozymandias, King of Kings;\nLook on my Works, ye Mighty, and despair!","Ozymandias","Percy Bysshe Shelley","Lines 10-11"],
  ["en","I celebrate myself, and sing myself,\nAnd what I assume you shall assume.","Leaves of Grass","Walt Whitman","Song of Myself, 1"],
  ["en","\"All right, then, I'll go to hell\"--and tore it up.","Adventures of Huckleberry Finn","Mark Twain","Chapter 31"],
  ["en","I'm not afraid of storms, for I'm learning how to sail my ship.","Little Women","Louisa May Alcott","Chapter 44"],
  ["en","Isn't it nice to think that tomorrow is a new day with no mistakes in it yet?","Anne of Green Gables","L. M. Montgomery","Chapter 21"],
  ["en","There is no place like home.","The Wonderful Wizard of Oz","L. Frank Baum","Chapter 4"],
  ["en","Welcome to my house! Enter freely and of your own will!","Dracula","Bram Stoker","Chapter 2"],
  ["en","When you have eliminated the impossible, whatever remains, however improbable, must be the truth.","The Sign of the Four","Arthur Conan Doyle","Chapter 6"],
  ["en","I am the master of my fate,\nI am the captain of my soul.","Invictus","William Ernest Henley","Stanza 4"],
  ["en","Fifteen men on the dead man's chest--\nYo-ho-ho, and a bottle of rum!","Treasure Island","Robert Louis Stevenson","Chapter 1"],

  ["ko","별 하나에 추억과\n별 하나에 사랑과\n별 하나에 쓸쓸함과\n별 하나에 동경과\n별 하나에 시와\n별 하나에 어머니, 어머니,","하늘과 바람과 별과 시 (1948)","윤동주","「별 헤는 밤」"],
  ["ko","우물 속에는 달이 밝고 구름이 흐르고 하늘이 펼치고 파아란 바람이 불고 가을이 있습니다.","하늘과 바람과 별과 시 (1948)","윤동주","「자화상」"],
  ["ko","인생은 살기 어렵다는데\n시가 이렇게 쉽게 씌어지는 것은\n부끄러운 일이다.","하늘과 바람과 별과 시 (1948)","윤동주","「쉽게 씌어진 시」"],
  ["ko","산산이 부서진 이름이여!\n허공중에 헤어진 이름이여!\n불러도 주인 없는 이름이여!\n부르다가 내가 죽을 이름이여!","진달래꽃 (1925)","김소월","「초혼」"],
  ["ko","엄마야 누나야 강변 살자\n뜰에는 반짝이는 금모래 빛\n뒷문 밖에는 갈잎의 노래\n엄마야 누나야 강변 살자","진달래꽃 (1925)","김소월","「엄마야 누나야」"],
  ["ko","아아, 님은 갔지마는 나는 님을 보내지 아니하였습니다.","님의 침묵 (1926)","한용운","「님의 침묵」"],
  ["ko","바람도 없는 공중에 수직의 파문을 내이며 고요히 떨어지는 오동잎은 누구의 발자취입니까.","님의 침묵 (1926)","한용운","「알 수 없어요」"],
  ["ko","날개야 다시 돋아라.\n날자. 날자. 날자. 한 번만 더 날자꾸나.\n한 번만 더 날아 보자꾸나.","날개 (1936)","이상","마지막 단락"],
  ["ko","13인의아해가도로로질주하오.\n(길은막다른골목이적당하오.)","오감도 (1934)","이상","시제1호"],
  ["ko","설렁탕을 사다 놓았는데 왜 먹지를 못하니, 왜 먹지를 못하니... 괴상하게도 오늘은! 운수가 좋더니만...","운수 좋은 날 (1924)","현진건","마지막 문장"],
  ["ko","지금 눈 내리고\n매화 향기 홀로 아득하니\n내 여기 가난한 노래의 씨를 뿌려라.","육사시집 (1946)","이육사","「광야」"],
  ["ko","내 고장 칠월은\n청포도가 익어 가는 시절.","육사시집 (1946)","이육사","「청포도」"],
  ["ko","지금은 남의 땅 -- 빼앗긴 들에도 봄은 오는가?","개벽 (1926)","이상화","「빼앗긴 들에도 봄은 오는가」"],
  ["ko","그날이 오면, 그날이 오면은\n삼각산이 일어나 더덩실 춤이라도 추고,\n한강 물이 뒤집혀 용솟음칠 그날이,","그날이 오면 (1949)","심훈","「그날이 오면」"],
  ["ko","넓은 벌 동쪽 끝으로\n옛이야기 지즐대는 실개천이 회돌아 나가고,\n얼룩백이 황소가\n해설피 금빛 게으른 울음을 우는 곳,\n\n그곳이 차마 꿈엔들 잊힐 리야.","정지용 시집 (1935)","정지용","「향수」"],
  ["ko","모란이 피기까지는\n나는 아직 나의 봄을 기다리고 있을 테요.","영랑 시집 (1935)","김영랑","「모란이 피기까지는」"],
  ["ko","아버지를 아버지라 부르지 못하고, 형을 형이라 부르지 못하니 어찌 사람이라 하겠습니까?","홍길동전","허균","첫 부분"],
  ["ko","이 몸이 죽고 죽어 일백 번 고쳐 죽어\n백골이 진토 되어 넋이라도 있고 없고\n님 향한 일편단심이야 가실 줄이 있으랴.","단심가","정몽주","시조"],
  ["ko","이런들 어떠하며 저런들 어떠하리\n만수산 드렁칡이 얽어진들 어떠하리\n우리도 이같이 얽어져 백 년까지 누리리라.","하여가","이방원","시조"],
  ["ko","청산리 벽계수야 수이 감을 자랑 마라\n일도 창해하면 다시 오기 어려워라\n명월이 만공산하니 쉬어 간들 어떠리.","청산리 벽계수야","황진이","시조"],
  ["ko","동짓달 기나긴 밤을 한 허리를 버혀 내어\n춘풍 이불 아래 서리서리 넣었다가\n어론 님 오신 날 밤이어든 굽이굽이 펴리라.","동짓달 기나긴 밤을","황진이","시조"],
  ["ko","태산이 높다 하되 하늘 아래 뫼이로다\n오르고 또 오르면 못 오를 리 없건마는\n사람이 제 아니 오르고 뫼만 높다 하더라.","태산가","양사언","시조"]
];

/* ---------- 명언 (퍼블릭 도메인) ---------- */
const LINES_QUOTE_EN=[
  ["en","Is it not pleasant to learn with a constant perseverance and application?","The Analects (tr. James Legge)","Confucius","Book 1, 1"],
  ["en","Learning without thought is labour lost; thought without learning is perilous.","The Analects (tr. James Legge)","Confucius","Book 2, 15"],
  ["en","When you know a thing, to hold that you know it; and when you do not know a thing, to allow that you do not know it--this is knowledge.","The Analects (tr. James Legge)","Confucius","Book 2, 17"],
  ["en","When I walk along with two others, they may serve me as my teachers.","The Analects (tr. James Legge)","Confucius","Book 7, 21"],
  ["en","What you do not want done to yourself, do not do to others.","The Analects (tr. James Legge)","Confucius","Book 15, 23"],
  ["en","Virtue is not left to stand alone. He who practises it will have neighbours.","The Analects (tr. James Legge)","Confucius","Book 4, 25"],
  ["en","The journey of a thousand li commences with a single step.","Tao Te Ching (tr. James Legge)","Laozi","Chapter 64"],
  ["en","He who overcomes others is strong; he who overcomes himself is mighty.","Tao Te Ching (tr. James Legge)","Laozi","Chapter 33"],
  ["en","The highest excellence is like that of water.","Tao Te Ching (tr. James Legge)","Laozi","Chapter 8"],
  ["en","The unexamined life is not worth living.","Apology (tr. Benjamin Jowett)","Plato","Socrates' defence"],
  ["en","The beginning is the most important part of the work.","The Republic (tr. Benjamin Jowett)","Plato","Book 2"],
  ["en","Wonder is the feeling of a philosopher, and philosophy begins in wonder.","Theaetetus (tr. Benjamin Jowett)","Plato","155d"],
  ["en","Know thyself.","Delphic maxims","Temple of Apollo at Delphi","Inscription"],
  ["en","Nothing in excess.","Delphic maxims","Temple of Apollo at Delphi","Inscription"],
  ["en","You cannot step twice into the same river.","Fragments","Heraclitus","Fragment 91"],
  ["en","One swallow does not make a summer, nor does one day.","Nicomachean Ethics (tr. W. D. Ross)","Aristotle","Book 1, Chapter 7"],
  ["en","No longer talk at all about the kind of man that a good man ought to be, but be such.","Meditations (tr. George Long)","Marcus Aurelius","Book 10, 16"],
  ["en","Very little indeed is necessary for living a happy life.","Meditations (tr. George Long)","Marcus Aurelius","Book 7, 67"],
  ["en","While we are postponing, life speeds by.","Moral Letters to Lucilius","Seneca","Letter 1"],
  ["en","It is not that we have a short time to live, but that we waste a lot of it.","On the Shortness of Life","Seneca","Chapter 1"],
  ["en","I came, I saw, I conquered.","The Twelve Caesars","Julius Caesar (via Suetonius)","Julius, 37"],
  ["en","The die is cast.","The Twelve Caesars","Julius Caesar (via Suetonius)","Julius, 32"],
  ["en","Fortune favours the brave.","Phormio","Terence","Line 203"],
  ["en","I think, therefore I am.","Discourse on the Method","Rene Descartes","Part 4"],
  ["en","Man is but a reed, the most feeble thing in nature; but he is a thinking reed.","Pensees (tr. W. F. Trotter)","Blaise Pascal","347"],
  ["en","Man is born free; and everywhere he is in chains.","The Social Contract (tr. G. D. H. Cole)","Jean-Jacques Rousseau","Book 1, Chapter 1"],
  ["en","And the life of man, solitary, poor, nasty, brutish, and short.","Leviathan","Thomas Hobbes","Chapter 13"],
  ["en","Knowledge is power.","Meditationes Sacrae","Francis Bacon","Of Heresies"],
  ["en","Reading maketh a full man; conference a ready man; and writing an exact man.","Essays","Francis Bacon","Of Studies"],
  ["en","Two things fill the mind with ever new and increasing admiration and awe: the starry heavens above and the moral law within.","Critique of Practical Reason (tr. T. K. Abbott)","Immanuel Kant","Conclusion"],
  ["en","He who has a why to live for can bear almost any how.","Twilight of the Idols","Friedrich Nietzsche","Maxims and Arrows, 12"],
  ["en","What does not destroy me, makes me stronger.","Twilight of the Idols","Friedrich Nietzsche","Maxims and Arrows, 8"],
  ["en","To err is human, to forgive divine.","An Essay on Criticism","Alexander Pope","Part 2"],
  ["en","A little learning is a dangerous thing.","An Essay on Criticism","Alexander Pope","Part 2"],
  ["en","Hope springs eternal in the human breast.","An Essay on Man","Alexander Pope","Epistle 1"],
  ["en","No man is an island, entire of itself; every man is a piece of the continent, a part of the main.","Devotions upon Emergent Occasions","John Donne","Meditation 17"],
  ["en","Never send to know for whom the bell tolls; it tolls for thee.","Devotions upon Emergent Occasions","John Donne","Meditation 17"],
  ["en","'Tis better to have loved and lost\nThan never to have loved at all.","In Memoriam A.H.H.","Alfred, Lord Tennyson","Canto 27"],
  ["en","To strive, to seek, to find, and not to yield.","Ulysses","Alfred, Lord Tennyson","Last line"],
  ["en","The pen is mightier than the sword.","Richelieu","Edward Bulwer-Lytton","Act 2, Scene 2"],
  ["en","Beauty is in the eye of the beholder.","Molly Bawn","Margaret Wolfe Hungerford","Novel (1878)"],
  ["en","Brevity is the soul of wit.","Hamlet","William Shakespeare","Act 2, Scene 2"],
  ["en","Love all, trust a few, do wrong to none.","All's Well That Ends Well","William Shakespeare","Act 1, Scene 1"],
  ["en","Neither a borrower nor a lender be.","Hamlet","William Shakespeare","Act 1, Scene 3"],
  ["en","The quality of mercy is not strained;\nIt droppeth as the gentle rain from heaven.","The Merchant of Venice","William Shakespeare","Act 4, Scene 1"],
  ["en","Some are born great, some achieve greatness, and some have greatness thrust upon 'em.","Twelfth Night","William Shakespeare","Act 2, Scene 5"],
  ["en","Early to bed and early to rise, makes a man healthy, wealthy and wise.","Poor Richard's Almanack","Benjamin Franklin","1735"],
  ["en","Well done is better than well said.","Poor Richard's Almanack","Benjamin Franklin","1737"],
  ["en","Lost time is never found again.","Poor Richard's Almanack","Benjamin Franklin","1748"],
  ["en","Diligence is the mother of good luck.","Poor Richard's Almanack","Benjamin Franklin","1736"],
  ["en","Little strokes fell great oaks.","Poor Richard's Almanack","Benjamin Franklin","1750"],
  ["en","God helps them that help themselves.","Poor Richard's Almanack","Benjamin Franklin","1736"],
  ["en","Trust thyself: every heart vibrates to that iron string.","Essays: First Series","Ralph Waldo Emerson","Self-Reliance"],
  ["en","A foolish consistency is the hobgoblin of little minds.","Essays: First Series","Ralph Waldo Emerson","Self-Reliance"],
  ["en","Nothing great was ever achieved without enthusiasm.","Essays: First Series","Ralph Waldo Emerson","Circles"],
  ["en","Hitch your wagon to a star.","Society and Solitude","Ralph Waldo Emerson","Civilization"],
  ["en","If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.","Walden","Henry David Thoreau","Conclusion"],
  ["en","Our life is frittered away by detail. Simplify, simplify.","Walden","Henry David Thoreau","Where I Lived, and What I Lived For"],
  ["en","The mass of men lead lives of quiet desperation.","Walden","Henry David Thoreau","Economy"],
  ["en","Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.","Gettysburg Address","Abraham Lincoln","1863"],
  ["en","Government of the people, by the people, for the people, shall not perish from the earth.","Gettysburg Address","Abraham Lincoln","1863"],
  ["en","With malice toward none, with charity for all.","Second Inaugural Address","Abraham Lincoln","1865"],
  ["en","A house divided against itself cannot stand.","House Divided Speech","Abraham Lincoln","1858"],
  ["en","We hold these truths to be self-evident, that all men are created equal.","Declaration of Independence","Thomas Jefferson","1776"],
  ["en","Give me liberty, or give me death!","Speech to the Virginia Convention","Patrick Henry","1775"],
  ["en","The only thing we have to fear is fear itself.","First Inaugural Address","Franklin D. Roosevelt","1933"],
  ["en","Ask not what your country can do for you--ask what you can do for your country.","Inaugural Address","John F. Kennedy","1961"],
  ["en","Do what you can, with what you have, where you are.","Theodore Roosevelt: An Autobiography","Theodore Roosevelt","1913"],
  ["en","Genius is one per cent inspiration and ninety-nine per cent perspiration.","Interview","Thomas A. Edison","c. 1903"],
  ["en","The best way out is always through.","North of Boston (1914)","Robert Frost","A Servant to Servants"],
  ["en","Courage is resistance to fear, mastery of fear--not absence of fear.","Pudd'nhead Wilson","Mark Twain","Chapter 12"],
  ["en","Truth is stranger than fiction, but it is because Fiction is obliged to stick to possibilities; Truth isn't.","Following the Equator","Mark Twain","Chapter 15"],
  ["en","Always do right. This will gratify some people and astonish the rest.","Note to Young People's Society","Mark Twain","1901"],
  ["en","The best and most beautiful things in the world cannot be seen nor touched, but are felt in the heart.","The Story of My Life (1903)","Helen Keller","Letters"],
  ["en","Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you.","The Bible (King James Version)","Matthew","7:7"]
];
const LINES_QUOTE_KO=[
  ["ko","배우고 때때로 그것을 익히면 또한 기쁘지 아니한가.","논어","공자","학이편"],
  ["ko","벗이 먼 곳에서 찾아오니 또한 즐겁지 아니한가.","논어","공자","학이편"],
  ["ko","아는 것을 안다 하고 모르는 것을 모른다 하는 것, 이것이 아는 것이다.","논어","공자","위정편"],
  ["ko","배우기만 하고 생각하지 않으면 얻는 것이 없고, 생각만 하고 배우지 않으면 위태롭다.","논어","공자","위정편"],
  ["ko","옛것을 익혀 새것을 알면 스승이 될 수 있다.","논어","공자","위정편"],
  ["ko","세 사람이 길을 가면 그중에 반드시 나의 스승이 있다.","논어","공자","술이편"],
  ["ko","자기가 하고 싶지 않은 일을 남에게 시키지 말라.","논어","공자","위령공편"],
  ["ko","지나친 것은 미치지 못한 것과 같다.","논어","공자","선진편"],
  ["ko","아는 자는 좋아하는 자만 못하고, 좋아하는 자는 즐기는 자만 못하다.","논어","공자","옹야편"],
  ["ko","덕은 외롭지 않으니 반드시 이웃이 있다.","논어","공자","이인편"],
  ["ko","군자는 화합하되 같아지지 않고, 소인은 같아지되 화합하지 못한다.","논어","공자","자로편"],
  ["ko","아침에 도를 들으면 저녁에 죽어도 좋다.","논어","공자","이인편"],
  ["ko","자기를 이기고 예로 돌아가는 것이 인이다.","논어","공자","안연편"],
  ["ko","천 리 길도 한 걸음부터 시작된다.","도덕경","노자","64장"],
  ["ko","가장 훌륭한 선은 물과 같다.","도덕경","노자","8장"],
  ["ko","남을 아는 자는 지혜롭고, 자신을 아는 자는 밝다.","도덕경","노자","33장"],
  ["ko","남을 이기는 자는 힘이 있고, 자신을 이기는 자는 강하다.","도덕경","노자","33장"],
  ["ko","만족할 줄 아는 자는 부유하다.","도덕경","노자","33장"],
  ["ko","하늘이 장차 큰 임무를 어떤 사람에게 내리려 할 때에는 반드시 먼저 그 마음과 뜻을 괴롭게 한다.","맹자","맹자","고자 하"],
  ["ko","하늘이 주는 때는 땅의 이로움만 못하고, 땅의 이로움은 사람의 화합만 못하다.","맹자","맹자","공손추 하"],
  ["ko","측은히 여기는 마음은 인의 시작이다.","맹자","맹자","공손추 상"],
  ["ko","푸른색은 쪽에서 나왔지만 쪽보다 더 푸르다.","순자","순자","권학편"],
  ["ko","반 걸음이 쌓이지 않으면 천 리에 이를 수 없다.","순자","순자","권학편"],
  ["ko","몸을 닦고 집안을 가지런히 한 뒤에 나라를 다스리고 천하를 평안하게 한다.","대학","증자","경 1장"],
  ["ko","우물 안 개구리에게는 바다를 이야기할 수 없다.","장자","장자","추수편"],
  ["ko","적을 알고 나를 알면 백 번 싸워도 위태롭지 않다.","손자병법","손무","모공편"],
  ["ko","한때의 분함을 참으면 백 날의 근심을 면한다.","명심보감","추적 엮음","계성편"],
  ["ko","착한 일을 하는 사람에게는 하늘이 복으로 갚고, 착하지 않은 일을 하는 사람에게는 하늘이 재앙으로 갚는다.","명심보감","추적 엮음","계선편"],
  ["ko","젊은 날은 다시 오지 않고 하루에 새벽은 두 번 오기 어렵다. 때를 놓치지 말고 힘써야 하니 세월은 사람을 기다려 주지 않는다.","잡시","도연명","제1수"],
  ["ko","소년은 늙기 쉽고 학문은 이루기 어려우니, 한 치의 짧은 시간도 가볍게 여기지 말라.","우성","주희","1~2구"],
  ["ko","사람이 이 세상에 태어나서 학문이 아니면 사람다운 사람이 될 수 없다.","격몽요결 (1577)","이이","서문"],
  ["ko","나라의 말이 중국과 달라 문자와 서로 통하지 아니하므로, 어리석은 백성이 이르고자 하는 바가 있어도 마침내 제 뜻을 펴지 못하는 사람이 많으니라. 내가 이를 가엾게 여겨 새로 스물여덟 자를 만드노니, 사람마다 쉽게 익혀 날마다 씀에 편안케 하고자 할 따름이니라.","훈민정음 (1446)","세종","어제 서문"],
  ["ko","지금 신에게는 아직 열두 척의 배가 있사옵니다.","장계 (1597)","이순신","명량 해전 직전"],
  ["ko","반드시 죽고자 하면 살고, 반드시 살고자 하면 죽는다.","난중일기","이순신","정유년 9월 15일"],
  ["ko","싸움이 한창 급하니 나의 죽음을 알리지 말라.","징비록 (유성룡)","이순신","노량 해전"],
  ["ko","하루라도 책을 읽지 않으면 입 안에 가시가 돋는다.","유묵 (1910)","안중근","뤼순 옥중"],
  ["ko","이익을 보거든 의를 생각하고, 위태로움을 보거든 목숨을 바쳐라.","유묵 (1910)","안중근","뤼순 옥중"],
  ["ko","네 소원이 무엇이냐 하고 하나님이 내게 물으시면, 나는 서슴지 않고 \"내 소원은 대한 독립이오.\" 하고 대답할 것이다.","백범일지 (1947)","김구","나의 소원"],
  ["ko","나는 우리나라가 세계에서 가장 아름다운 나라가 되기를 원한다. 가장 부강한 나라가 되기를 원하는 것은 아니다.","백범일지 (1947)","김구","나의 소원"],
  ["ko","오직 한없이 가지고 싶은 것은 높은 문화의 힘이다. 문화의 힘은 우리 자신을 행복되게 하고, 나아가서 남에게 행복을 주기 때문이다.","백범일지 (1947)","김구","나의 소원"],
  ["ko","낙망은 청년의 죽음이요, 청년이 죽으면 민족이 죽는다.","도산 안창호 어록","안창호","전하는 말"],
  ["ko","성찰하지 않는 삶은 살 가치가 없다.","소크라테스의 변명","플라톤","소크라테스의 변론"],
  ["ko","시작이 일의 가장 중요한 부분이다.","국가","플라톤","2권"],
  ["ko","같은 강물에 두 번 발을 담글 수는 없다.","단편","헤라클레이토스","단편 91"],
  ["ko","제비 한 마리가 왔다고 봄이 오는 것은 아니다.","니코마코스 윤리학","아리스토텔레스","1권 7장"],
  ["ko","우리에게 주어진 시간이 짧은 것이 아니라, 우리가 그 많은 시간을 낭비하는 것이다.","인생의 짧음에 대하여","세네카","1장"],
  ["ko","좋은 사람이 어떠해야 하는지 논하느라 더는 시간을 허비하지 말라. 그런 사람이 되어라.","명상록","마르쿠스 아우렐리우스","10권 16"],
  ["ko","나는 생각한다, 그러므로 나는 존재한다.","방법서설","데카르트","4부"],
  ["ko","인간은 자연에서 가장 연약한 한 줄기 갈대에 불과하다. 그러나 그는 생각하는 갈대이다.","팡세","파스칼","347"],
  ["ko","인간은 자유롭게 태어났으나, 어디에서나 사슬에 묶여 있다.","사회계약론","루소","1권 1장"],
  ["ko","아는 것이 힘이다.","성스러운 명상","프랜시스 베이컨","이단에 대하여"],
  ["ko","독서는 충실한 사람을, 토론은 준비된 사람을, 쓰기는 정확한 사람을 만든다.","수상록","프랜시스 베이컨","학문에 대하여"],
  ["ko","내 마음을 늘 새롭고 더 큰 감탄과 경외로 채우는 것이 두 가지 있다. 내 위의 별이 빛나는 하늘과 내 안의 도덕 법칙이다.","실천이성비판","칸트","맺음말"],
  ["ko","나를 죽이지 못하는 것은 나를 더 강하게 만든다.","우상의 황혼","니체","잠언과 화살 8"],
  ["ko","인간은 노력하는 한 방황한다.","파우스트","괴테","천상의 서곡"],
  ["ko","국민의, 국민에 의한, 국민을 위한 정부는 이 땅에서 사라지지 않을 것이다.","게티즈버그 연설 (1863)","에이브러햄 링컨","마지막 문장"],
  ["ko","일찍 자고 일찍 일어나면 건강하고 부유하고 지혜로워진다.","가난한 리처드의 달력","벤저민 프랭클린","1735년"],
  ["ko","천재는 1퍼센트의 영감과 99퍼센트의 노력으로 이루어진다.","인터뷰","토머스 에디슨","1903년경"],
  ["ko","단순하게, 단순하게 살라.","월든","헨리 데이비드 소로","나는 어디서 무엇을 위해 살았는가"],
  ["ko","자신을 믿어라. 모든 마음은 그 강철 같은 줄에 맞추어 울린다.","자기 신뢰","랠프 월도 에머슨","에세이 제1집"],
  ["ko","행복한 가정은 모두 비슷하고, 불행한 가정은 저마다의 이유로 불행하다.","안나 카레니나","톨스토이","1부 1장"],
  ["ko","가는 말이 고와야 오는 말이 곱다.","한국 속담","작자 미상","속담"],
  ["ko","낮말은 새가 듣고 밤말은 쥐가 듣는다.","한국 속담","작자 미상","속담"],
  ["ko","티끌 모아 태산.","한국 속담","작자 미상","속담"],
  ["ko","백지장도 맞들면 낫다.","한국 속담","작자 미상","속담"],
  ["ko","고생 끝에 낙이 온다.","한국 속담","작자 미상","속담"]
];
[LINES_LIT,LINES_QUOTE_EN,LINES_QUOTE_KO].forEach(list=>list.forEach(([lang,t,title,author,page])=>PASSAGES.push({lang,t,title,author,page})));
PASSAGES.forEach(p=>{p.t=p.t.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[—–]/g,'--').replace(/…/g,'...')});

/* =========================================================
   Hangul (두벌식) automaton
   ========================================================= */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const VCOMB={'ㅗㅏ':'ㅘ','ㅗㅐ':'ㅙ','ㅗㅣ':'ㅚ','ㅜㅓ':'ㅝ','ㅜㅔ':'ㅞ','ㅜㅣ':'ㅟ','ㅡㅣ':'ㅢ'};
const JCOMB={'ㄱㅅ':'ㄳ','ㄴㅈ':'ㄵ','ㄴㅎ':'ㄶ','ㄹㄱ':'ㄺ','ㄹㅁ':'ㄻ','ㄹㅂ':'ㄼ','ㄹㅅ':'ㄽ','ㄹㅌ':'ㄾ','ㄹㅍ':'ㄿ','ㄹㅎ':'ㅀ','ㅂㅅ':'ㅄ'};
const VSPLIT={},JSPLIT={};
for(const k in VCOMB) VSPLIT[VCOMB[k]]=[k[0],k[1]];
for(const k in JCOMB) JSPLIT[JCOMB[k]]=[k[0],k[1]];
const isV=j=>JUNG.includes(j);

class Hangul{
  constructor(){this.reset()}
  reset(){this.c='';this.v='';this.f='';this.keys=[]}
  empty(){return this.keys.length===0}
  char(){
    if(this.c&&this.v) return String.fromCharCode(0xAC00+(CHO.indexOf(this.c)*21+JUNG.indexOf(this.v))*28+JONG.indexOf(this.f));
    return this.c||this.v;
  }
  ap(j){
    this.keys.push(j);
    if(isV(j)) this.v=this.v?VCOMB[this.v+j]:j;
    else if(!this.c&&!this.v) this.c=j;
    else if(!this.f) this.f=j;
    else this.f=JCOMB[this.f+j];
  }
  rebuild(keys){this.reset();keys.forEach(k=>this.ap(k))}
  back(){this.rebuild(this.keys.slice(0,-1))}
  feed(j){ // returns committed chars
    const out=[];
    const restart=()=>{out.push(this.char());this.reset();this.ap(j)};
    if(this.empty()){this.ap(j);return out}
    if(isV(j)){
      if(this.f){
        const last=this.keys[this.keys.length-1];
        this.rebuild(this.keys.slice(0,-1));
        out.push(this.char());this.reset();this.ap(last);this.ap(j);
      }else if(this.v){ VCOMB[this.v+j]?this.ap(j):restart() }
      else this.ap(j);
    }else{
      if(!this.v||!this.c) restart();
      else if(!this.f) JONG.includes(j)?this.ap(j):restart();
      else JCOMB[this.f+j]?this.ap(j):restart();
    }
    return out;
  }
}
function jamoSeq(ch){
  const c=ch.charCodeAt(0)-0xAC00;
  if(c<0||c>11171) return [ch];
  const cho=CHO[Math.floor(c/588)], jung=JUNG[Math.floor((c%588)/28)], jong=JONG[c%28];
  return [cho,...(VSPLIT[jung]||[jung]),...(jong?(JSPLIT[jong]||[jong]):[])];
}

/* =========================================================
   keyboard layout (도안의 줄 배치: 12+1 / 1+12+1 / 1+11+1 / 1+10+1 / 스페이스)
   size: r=원형, w=넓은 키, s=스페이스
   ========================================================= */
const K=(code,n,s,k,ks,size,cls,label,sub)=>({code,n,s,k,ks,size:size||'r',cls,label,sub});
const ROWS=[
  {x:10.6,keys:[K('Digit1','1','!'),K('Digit2','2','@'),K('Digit3','3','#'),K('Digit4','4','$'),K('Digit5','5','%'),K('Digit6','6','^'),K('Digit7','7','&'),K('Digit8','8','*'),K('Digit9','9','('),K('Digit0','0',')'),K('Minus','-','_'),K('Equal','=','+'),K('Finish',0,0,0,0,'w','o','FINISH')]},
  {x:-0.5,keys:[K('Tab',0,0,0,0,'w','','TAB'),K('KeyQ','q','Q','ㅂ','ㅃ'),K('KeyW','w','W','ㅈ','ㅉ'),K('KeyE','e','E','ㄷ','ㄸ'),K('KeyR','r','R','ㄱ','ㄲ'),K('KeyT','t','T','ㅅ','ㅆ'),K('KeyY','y','Y','ㅛ'),K('KeyU','u','U','ㅕ'),K('KeyI','i','I','ㅑ'),K('KeyO','o','O','ㅐ','ㅒ'),K('KeyP','p','P','ㅔ','ㅖ'),K('BracketLeft','[','{'),K('BracketRight',']','}'),K('Backspace',0,0,0,0,'w','','BACK ⌫')]},
  {x:-8.3,keys:[K('CapsLock',0,0,0,0,'w','','LOCK'),K('KeyA','a','A','ㅁ'),K('KeyS','s','S','ㄴ'),K('KeyD','d','D','ㅇ'),K('KeyF','f','F','ㄹ'),K('KeyG','g','G','ㅎ'),K('KeyH','h','H','ㅗ'),K('KeyJ','j','J','ㅓ'),K('KeyK','k','K','ㅏ'),K('KeyL','l','L','ㅣ'),K('Semicolon',';',':'),K('Quote',"'",'"'),K('Enter',0,0,0,0,'w','','RETURN')]},
  {x:-0.5,keys:[K('ShiftLeft',0,0,0,0,'w','','SHIFT'),K('KeyZ','z','Z','ㅋ'),K('KeyX','x','X','ㅌ'),K('KeyC','c','C','ㅊ'),K('KeyV','v','V','ㅍ'),K('KeyB','b','B','ㅠ'),K('KeyN','n','N','ㅜ'),K('KeyM','m','M','ㅡ'),K('Comma',',','<'),K('Period','.','>'),K('Slash','/','?'),K('ShiftRight',0,0,0,0,'w','','SHIFT')]},
  {x:-8.3,last:true,keys:[K('ArrowLeft',0,0,0,0,'r','arrow','◀'),K('Space',0,0,0,0,'s','',''),K('ArrowRight',0,0,0,0,'r','arrow','▶')]}
];
const KEYS={},KEYEL={},CHAR2KEY={},JAMO2KEY={};

function buildKeyboard(){
  const kb=$('#kb');
  ROWS.forEach(row=>{
    const r=document.createElement('div');r.className='row'+(row.last?' last':'');r.style.transform='translateX('+row.x+'px)';
    row.keys.forEach(k=>{
      KEYS[k.code]=k;
      const b=document.createElement('button');
      b.className='key '+(k.size==='r'?'':k.size)+' '+(k.cls||'');b.tabIndex=-1;
      let inner;
      if(k.label!==undefined) inner='<span class="lab'+(k.sub?' hs':'')+'">'+esc(k.label)+'</span>'+(k.sub?'<span class="sub">'+esc(k.sub)+'</span>':'');
      else if(/^Key/.test(k.code)) inner='<span class="lg">'+k.s+'</span><span class="ko">'+k.k+(k.ks?'<em>'+k.ks+'</em>':'')+'</span>';
      else inner='<span class="sy-s">'+esc(k.s)+'</span><span class="sy-n">'+esc(k.n)+'</span>';
      b.innerHTML='<span class="cap">'+inner+'</span>';
      b.addEventListener('pointerdown',e=>{
        e.preventDefault();
        try{b.setPointerCapture(e.pointerId)}catch(_){}
        vkDown(k.code);
      });
      const up=()=>keyUp(k.code);
      b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
      r.appendChild(b);KEYEL[k.code]=b;
      if(k.n){CHAR2KEY[k.n]={code:k.code,shift:false};CHAR2KEY[k.s]={code:k.code,shift:true}}
      if(k.k){JAMO2KEY[k.k]={code:k.code,shift:false};if(k.ks)JAMO2KEY[k.ks]={code:k.code,shift:true}}
    });
    kb.appendChild(r);
  });
}
function keyDown(code){const el=KEYEL[code];if(el)el.classList.add('down')}
function keyUp(code){const el=KEYEL[code];if(el)el.classList.remove('down')}
/* 가상 키 누름/뗌 (2D 키보드와 3D 키보드가 함께 사용) */
function vkDown(code){actx();keyDown(code);userPress(code,false)}
function vkUp(code){keyUp(code)}
function flashKey(code,ms){keyDown(code);setTimeout(()=>keyUp(code),ms||85)}

/* =========================================================
   audio (synthesized)
   ========================================================= */
let ac=null,master=null,fxOut=null,nbuf=null,volume=70,soundOn=true;
const masterLevel=()=>.8*Math.pow(volume/100,1.3);
function actx(){
  if(!ac){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    ac=new C();master=ac.createGain();master.gain.value=masterLevel();master.connect(ac.destination);
    fxOut=ac.createGain();fxOut.gain.value=.45;fxOut.connect(ac.destination); // 다이얼 on/off 전용
  }
  if(ac.state==='suspended')ac.resume();
  return ac;
}
function noiseBuf(){
  if(!nbuf){const len=ac.sampleRate*2;nbuf=ac.createBuffer(1,len,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1}
  return nbuf;
}
function burst({t=0,dur=.04,f=2400,q=.9,g=.5,type='bandpass',force=false}={}){
  if(!soundOn&&!force)return;const a=actx();if(!a)return;
  const s=a.createBufferSource();s.buffer=noiseBuf();
  const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const gn=a.createGain();const T=a.currentTime+t;
  gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(g,T+.002);gn.gain.exponentialRampToValueAtTime(.0008,T+dur);
  s.connect(fl);fl.connect(gn);gn.connect(force?fxOut:master);s.start(T,Math.random()*1.5);s.stop(T+dur+.03);
}
function tone({t=0,f=120,f2=0,dur=.05,g=.3,type='sine',force=false}={}){
  if(!soundOn&&!force)return;const a=actx();if(!a)return;
  const o=a.createOscillator();o.type=type;const gn=a.createGain();const T=a.currentTime+t;
  o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+dur);
  gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(g,T+.003);gn.gain.exponentialRampToValueAtTime(.0008,T+dur);
  o.connect(gn);gn.connect(force?fxOut:master);o.start(T);o.stop(T+dur+.03);
}
const sndDialSwitch=()=>{burst({f:3400,dur:.022,g:.5,q:2,force:true});tone({f:380,f2:180,dur:.035,g:.2,force:true})};
const sndRuleTick=()=>{burst({f:1900+Math.random()*700,dur:.022,g:.38,q:1.2});tone({f:130,f2:70,dur:.03,g:.14})};
const sndKey=()=>{burst({f:1700+Math.random()*900,dur:.035,g:.55,q:1.1});burst({f:4300,dur:.014,g:.22,q:2});tone({f:150,f2:70,dur:.045,g:.28})};
const sndSpace=()=>{burst({f:850,dur:.05,g:.4,q:.8});tone({f:95,f2:55,dur:.06,g:.3})};
const sndReturn=()=>{for(let i=0;i<5;i++)burst({t:i*.028,f:2900+i*120,dur:.014,g:.26,q:3});burst({f:700,dur:.2,g:.12,type:'lowpass'});tone({t:.16,f:170,f2:80,dur:.07,g:.3})};
const sndBeep=()=>{tone({f:1760,dur:.08,g:.16,type:'sine'});tone({f:3520,dur:.05,g:.03,type:'sine'})};
const sndSwitch=()=>{burst({f:3600,dur:.02,g:.4,q:2});tone({f:420,f2:200,dur:.03,g:.15})};
const sndThunk=()=>{tone({f:90,f2:60,dur:.08,g:.35});burst({f:500,dur:.04,g:.2})};
function sndCut(dur=1.25){
  if(!soundOn)return;const a=actx();if(!a)return;
  const s=a.createBufferSource();s.buffer=noiseBuf();
  const hp=a.createBiquadFilter();hp.type='bandpass';hp.Q.value=1.4;
  const T=a.currentTime;hp.frequency.setValueAtTime(2200,T);hp.frequency.exponentialRampToValueAtTime(6500,T+dur);
  const gn=a.createGain();gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(.35,T+.04);gn.gain.setValueAtTime(.35,T+dur-.15);gn.gain.exponentialRampToValueAtTime(.001,T+dur);
  const lfo=a.createOscillator();lfo.frequency.value=38;const lg=a.createGain();lg.gain.value=.22;lfo.connect(lg);lg.connect(gn.gain);
  s.connect(hp);hp.connect(gn);gn.connect(master);s.start(T);s.stop(T+dur+.05);lfo.start(T);lfo.stop(T+dur+.05);
  burst({t:dur-.05,f:3000,dur:.05,g:.5,q:1.5});
}
/* 봉투를 여닫는 종이 스치는 소리 */
function sndEnvelope(){for(let i=0;i<5;i++)burst({t:i*.03,f:900+Math.random()*900,dur:.07,g:.12,q:.6})}
function sndTear(){for(let i=0;i<14;i++)burst({t:i*.035+Math.random()*.02,f:1200+Math.random()*2400,dur:.06,g:.22+Math.random()*.2,q:.7})}

/* =========================================================
   state
   ========================================================= */
let lang='ko',inputMode='ko',autoOn=true,freeMode=false;
let busy=false,finishing=false,caps=false,sticky=false,overlayOpen=false;
let blocks=[],curBlock=null,blockSeq=0;
const hist={ko:[],en:[]},histIdx={ko:-1,en:-1};
let doc=null,cur={line:TOP,col:0},compItem=null,ink='user',lastHot=null;
const hg=new Hangul();
const paperEl=$('#paper'),linesEl=$('#lines'),hammer=$('#hammer'),lcd=$('#lcd');
let slots=[],stripSpans=[],stripX=[0],lcdMsg=null,lcdTimer=0;

function makeBlock(mode,p){const b={id:++blockSeq,mode,typed:''};initPassage(b,p);return b}
function initPassage(b,p){
  b.passage=p||null;b.completed=false;b.passageEnd=null;
  b.segs=p?segmentPassage(p.t,COLS):[];b.seg=0;
  b.segStartCol=cur.col;b.segTyped0=b.typed.length;
}
/* 원문을 종이 한 줄(COLS칸)에 들어가는 조각으로 나눔.
   줄을 나눠야 할 때는 되도록 문장 끝(. ! ?)에서 끊고, 없으면 마지막 띄어쓰기에서 끊는다.
   줄이 나뉘는 자리의 공백/줄바꿈은 Enter가 대신함 */
const isSentEnd=c=>c==='.'||c==='!'||c==='?'||c==='。';
const isCloser=c=>c==='"'||c==="'"||c===')'||c===']';
function segmentPassage(t,width){
  const segs=[],n=t.length,minW=Math.floor(width*.3);let ls=0;
  const ABBR=/^\(?(mr|mrs|ms|dr|st|jr|sr|prof|mt|vs|etc|no|[a-z])\.$/i; // 약어·이니셜은 문장 끝이 아님
  const endsSentence=(s,j)=>{
    let k=j-1;while(k>s&&isCloser(t[k]))k--;
    if(k<s||!isSentEnd(t[k]))return false;
    if(t[k]==='.'){const word=t.slice(t.lastIndexOf(' ',k)+1,k+1);if(ABBR.test(word))return false}
    return true;
  };
  for(;;){
    let nl=t.indexOf('\n',ls);if(nl<0)nl=n;
    let s=ls;
    if(s===nl)segs.push({s,e:s});
    while(s<nl){
      let w=0,j=s,lastSpace=-1,lastSent=-1;
      while(j<nl){
        const cw=isWide(t[j])?2:1;if(w+cw>width)break;
        if(t[j]===' '){lastSpace=j;if(w>=minW&&endsSentence(s,j))lastSent=j}
        w+=cw;j++;
      }
      if(j>=nl){segs.push({s,e:nl});break}
      if(t[j]===' '&&w>=minW&&endsSentence(s,j))lastSent=j;
      const cut=lastSent>s?lastSent:(t[j]===' '?j:(lastSpace>s?lastSpace:-1));
      if(cut>s){segs.push({s,e:cut});s=cut+1}
      else{segs.push({s,e:j});s=j}
    }
    if(nl>=n)break;
    ls=nl+1;
  }
  return segs;
}
const hasWriting=b=>b.typed.length>0||(compItem&&compItem.block===b.id);

function randomPassage(l){
  const pool=PASSAGES.filter(p=>p.lang===l);
  const recent=hist[l].slice(-Math.min(4,pool.length-1));
  const c=pool.filter(p=>!recent.includes(p));
  return c[Math.floor(Math.random()*c.length)];
}
function freshPassage(){hist[lang].push(randomPassage(lang));histIdx[lang]=hist[lang].length-1;return hist[lang][histIdx[lang]]}
function nextPassage(){
  if(histIdx[lang]<hist[lang].length-1){histIdx[lang]++;return hist[lang][histIdx[lang]]}
  return freshPassage();
}
function prevPassage(){if(histIdx[lang]>0)histIdx[lang]--;return hist[lang][histIdx[lang]]}
const curHist=()=>hist[lang][histIdx[lang]];

/* =========================================================
   paper & hammer
   ========================================================= */
/* preset=true : 첫 화면 — "-" 줄이 이미 찍힌 상태로 TOP 줄에서 시작
   preset=false: 필사 종료 후 새 종이 — RULE_LINE에서 시작해 "-" 줄을 자동 입력(typeSheetHeader)  */
function newDoc(preset=true){
  doc={lines:[],els:[]};linesEl.innerHTML='';lastHot=null;
  for(let i=0;i<=TOP;i++)addLine();
  if(preset)presetRule(RULE_LINE);
  cur={line:preset?TOP:RULE_LINE,col:0};compItem=null;hg.reset();edgeBeeped=false;
  sizePaper();
}
/* 서명 아래 "-" 줄을 소리·해머 없이 미리 찍어 둠 (첫 화면용. 필사 종료 후 새 종이는 drawRule로 자동 입력) */
function presetRule(ln){
  for(let c=0;c<COLS;c++){
    const s=document.createElement('span');
    s.className='ch';s.textContent='-';s.style.left=(c*CW)+'px';s.style.width=CW+'px';
    s.style.opacity=(.82+Math.random()*.18).toFixed(2);
    doc.lines[ln].push({ch:'-',w:1,col:c,line:ln,t:'sep',el:s,block:0});doc.els[ln].appendChild(s);
  }
}
function addLine(){
  const el=document.createElement('div');el.className='line';el.style.top=(doc.lines.length*LH)+'px';
  linesEl.appendChild(el);doc.lines.push([]);doc.els.push(el);
}
function sizePaper(){paperEl.style.height=((doc.lines.length+6)*LH)+'px'}
const paperY=()=>PW_H-LINE_GAP-(cur.line+1)*LH;
function positionPaper(){paperEl.style.transform='translateY('+paperY()+'px)'}

function strike(){hammer.classList.remove('strike');void hammer.offsetWidth;hammer.classList.add('strike')}
/* 해머: 두 갈래 사이의 틈이 정확히 인쇄될 칸과 겹치도록 배치 */
const PRONG=11.83;
function setHammer(col,w){hammer.style.left=(ML+col*CW-PRONG)+'px';hammer.style.width=(w*CW+PRONG*2)+'px'}
function moveHammer(){
  if(compItem){setHammer(compItem.col,2);return}
  let w=inputMode==='ko'?2:1;
  if(cur.col+w>COLS)w=Math.max(1,COLS-cur.col);
  setHammer(Math.min(cur.col,COLS-1),w);
}
function lineFeed(){
  cur.line++;cur.col=0;
  while(doc.lines.length<=cur.line)addLine();
  edgeBeeped=false;sizePaper();positionPaper();moveHammer();sndReturn();
}
/* 종이 끝 처리: 사용자 입력은 줄 끝을 넘지 않는다 */
let edgeBeeped=false;
function edgeCheck(){
  if(ink!=='user'||edgeBeeped)return;
  if(cur.col+(inputMode==='ko'?2:1)>COLS){edgeBeeped=true;sndBeep()}
}
function edgeReject(){
  sndBeep();edgeBeeped=true;
  hammer.classList.remove('nudge');void hammer.offsetWidth;hammer.classList.add('nudge');
}
const fits=w=>cur.col+w<=COLS;
function markHot(el){if(lastHot)lastHot.classList.remove('hot');lastHot=el;if(el)el.classList.add('hot')}
let sheetStart=null;   // 이 종이에 사용자가 첫 글자를 친 시각
function placeChar(ch,type){
  if(type==='user'&&!sheetStart)sheetStart=new Date();
  const w=isWide(ch)?2:1;
  if(cur.col+w>COLS){lineFeed();if(ch===' ')return null}
  const s=document.createElement('span');
  s.className='ch';s.textContent=ch;
  s.style.left=(cur.col*CW)+'px';s.style.width=(w*CW)+'px';
  s.style.opacity=(.82+Math.random()*.18).toFixed(2);
  s.style.transform='translateY('+(Math.random()*.9-.45).toFixed(2)+'px)';
  const it={ch,w,col:cur.col,line:cur.line,t:type,el:s,block:curBlock?curBlock.id:0};
  doc.lines[cur.line].push(it);doc.els[cur.line].appendChild(s);
  if(ch!==' ')markHot(s);
  cur.col+=w;
  strike();moveHammer();
  return it;
}
function setItemChar(it,ch){it.ch=ch;it.el.textContent=ch;markHot(it.el);strike()}
function removeItem(it){
  const arr=doc.lines[it.line];const i=arr.indexOf(it);if(i>=0)arr.splice(i,1);
  if(lastHot===it.el)lastHot=null;
  it.el.remove();if(it.line===cur.line)cur.col=it.col;moveHammer();
}
function putChar(ch){
  if(ink==='user'&&!fits(isWide(ch)?2:1)){edgeReject();return null}
  const it=placeChar(ch,ink);
  if(ink==='user'){curBlock.typed+=ch;edgeCheck()}
  return it;
}
function finalizeComp(ch){
  setItemChar(compItem,ch);
  if(compItem.t==='user')curBlock.typed+=ch;
  compItem=null;
}
function syncComp(out){
  for(const ch of out){ if(compItem)finalizeComp(ch); else putChar(ch); }
  const c=hg.char();
  if(c){
    if(compItem)setItemChar(compItem,c);
    else if(ink==='user'&&!fits(2)){hg.reset();edgeReject()} // 새 글자가 들어갈 자리가 없음
    else{compItem=placeChar(c,ink);edgeCheck()}
  }
  else if(compItem){removeItem(compItem);compItem=null}
  moveHammer();
}
function commitComp(){
  if(hg.empty())return;
  const c=hg.char();hg.reset();
  if(compItem)finalizeComp(c);
  moveHammer();
}

/* =========================================================
   input core: real keys, virtual keys and auto-typing all land here
   ========================================================= */
function press(code,shift){
  const isUser=ink==='user';
  if(code==='Backspace'){doBackspace();return}
  if(code==='Enter'){commitComp();if(isUser)curBlock.typed+='\n';lineFeed();if(isUser)advanceSeg();after();return}
  if(code==='Space'){commitComp();if(isUser&&!fits(1)){edgeReject();return}putChar(' ');sndSpace();after();return}
  if(code==='Tab'){commitComp();if(isUser&&!fits(1)){edgeReject();return}const n=5-(cur.col%5);for(let i=0;i<n&&cur.col<COLS;i++)putChar(' ');sndSpace();after();return}
  if(code==='Lang'){commitComp();setInputMode(inputMode==='ko'?'en':'ko');sndSwitch();return}
  if(code==='CapsLock'){caps=!caps;sndSwitch();updateUI();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){sticky=!sticky;sndSwitch();updateUI();return}
  if(code==='ArrowLeft'){navPrev();return}
  if(code==='ArrowRight'){navNext();return}
  const k=KEYS[code];if(!k||!k.n)return;
  const sh=shift||(isUser&&sticky);
  if(isUser){
    // 종이 끝: Enter 외 입력은 막고 비프음 + 해머 튕김
    const needNew=k.k&&inputMode==='ko'?(hg.empty()?2:0):1;
    if(needNew===1)commitComp();
    if(needNew&&!fits(needNew)){edgeReject();return}
  }
  if(isUser&&sticky){sticky=false}
  sndKey();
  if(k.k&&inputMode==='ko'){
    const j=sh&&k.ks?k.ks:k.k;
    syncComp(hg.feed(j));after();return;
  }
  let ch;
  if(/^Key/.test(code)){const capsEff=isUser?caps:false;ch=(sh!==capsEff)?k.s:k.n}
  else ch=sh?k.s:k.n;
  commitComp();putChar(ch);after();
}
function after(){if(ink==='user')checkComplete();updateUI()}

function doBackspace(){
  if(!hg.empty()){hg.back();syncComp([]);sndKey();updateUI();return}
  const arr=doc.lines[cur.line];const it=arr[arr.length-1];
  if(!it||it.t!=='user'||it.block!==curBlock.id||!curBlock.typed.length){sndThunk();flashLCD('CORRECT: LINE ONLY');return}
  removeItem(it);curBlock.typed=curBlock.typed.slice(0,-1);
  burst({f:1200,dur:.05,g:.4});updateUI();
}

/* Enter: 다음 줄 문구를 표시 (마지막 줄에서 Enter면 문구 완료) */
function advanceSeg(){
  const b=curBlock;if(!b||b.mode!=='passage'||b.completed)return;
  if(b.seg<b.segs.length-1){b.seg++;b.segStartCol=cur.col;b.segTyped0=b.typed.length;renderStrip()}
  else completePassage(b);
}
function completePassage(b){
  b.completed=true;b.passageEnd=b.typed.length;
  flashLCD('PASSAGE COMPLETE',1600);renderStrip();
  if(autoOn){const p=b.passage;enqueue(()=>typeBiblio(p))}
}
function checkComplete(){
  const b=curBlock;if(!b||b.mode!=='passage'||b.completed)return;
  if(b.seg!==b.segs.length-1)return;
  const sg=b.segs[b.seg],len=sg.e-sg.s;let lt=b.typed.length-b.segTyped0;
  if(lt===len-1&&compItem&&hg.char()===b.passage.t[sg.e-1]){commitComp();lt=b.typed.length-b.segTyped0}
  if(lt>=len)completePassage(b);
}

function setInputMode(m){
  inputMode=m;
  document.body.classList.toggle('mode-ko',m==='ko');
  document.body.classList.toggle('mode-en',m==='en');
  moveHammer();updateUI();
}

/* ---------- queue for automatic actions ---------- */
const queue=[];
function enqueue(fn){queue.push(fn);if(!busy)runQueue()}
async function runQueue(){
  busy=true;updateUI();
  while(queue.length){const fn=queue.shift();try{await fn()}catch(e){console.error(e)}}
  busy=false;ink='user';updateUI();
}

/* ---------- auto typing: drives the same keys ---------- */
async function tap(code,shift,d){
  if(shift)keyDown('ShiftLeft');
  flashKey(code,Math.min(90,(d||40)+20));
  press(code,!!shift);
  await sleep(d||40);
  if(shift)keyUp('ShiftLeft');
}
async function typeText(str,d){
  d=d||42;const saved=inputMode;
  for(const ch of str){
    if(ch==='\n'){await tap('Enter',false,d+70);continue}
    if(ch===' '){await tap('Space',false,d);continue}
    const cc=ch.charCodeAt(0);
    if((cc>=0xAC00&&cc<=0xD7A3)||JAMO2KEY[ch]){
      if(inputMode!=='ko')await tap('Lang',false,80);
      const seq=jamoSeq(ch);
      for(let i=0;i<seq.length;i++){const k=JAMO2KEY[seq[i]];if(k)await tap(k.code,k.shift,i===seq.length-1?d:26)}
      continue;
    }
    if(/[A-Za-z]/.test(ch)){
      if(inputMode!=='en')await tap('Lang',false,80);
      const k=CHAR2KEY[ch];await tap(k.code,k.shift,d);continue;
    }
    const k=CHAR2KEY[ch];
    if(k){await tap(k.code,k.shift,d);continue}
    commitComp();putChar(ch);sndKey();updateUI();await sleep(d); // 키보드에 없는 문자: 해머만 이동
  }
  commitComp();
  if(inputMode!==saved)await tap('Lang',false,80);
}
async function typeBiblio(p){
  ink='biblio';commitComp();
  if(cur.col>0)await tap('Enter',false,110);
  await tap('Enter',false,110);
  await typeText('PASSAGE SOURCE\n'+p.title+'\n'+p.author+'\n'+p.page+'\n');
  ink='user';updateUI();
}
/* "-"를 종이 왼쪽 끝에서 오른쪽 끝까지 한 글자씩 쳐서 줄을 긋는다 */
function placeAt(col,ch,type){
  const s=document.createElement('span');
  s.className='ch';s.textContent=ch;s.style.left=(col*CW)+'px';s.style.width=CW+'px';
  s.style.opacity=(.82+Math.random()*.18).toFixed(2);
  const it={ch,w:1,col,line:cur.line,t:type,el:s,block:curBlock?curBlock.id:0};
  doc.lines[cur.line].push(it);doc.els[cur.line].appendChild(s);
  markHot(s);setHammer(col,1);strike();
}
async function drawRule(type){
  ink=type;commitComp();
  if(cur.col>0)await tap('Enter',false,110);
  hammer.style.transition='left .1s ease-out,width .1s';setHammer(0,1);await sleep(140);
  hammer.style.transition='left .016s linear,width .1s';
  for(let c=0;c<COLS;c++){flashKey('Minus',30);sndRuleTick();placeAt(c,'-',type);await sleep(17)}
  hammer.style.transition='';markHot(null);
  await sleep(70);lineFeed();await sleep(120);
}

/* ---------- block / passage switching ---------- */
function switchTo(mode,p){
  enqueue(async()=>{
    ink='user';commitComp();
    const b=curBlock;
    if(b.mode===mode&&b.passage===p&&!b.completed){renderStrip();updateUI();return}
    if(hasWriting(b)){
      await drawRule('sep');ink='user';
      curBlock=makeBlock(mode,p);blocks.push(curBlock);
    }else{b.mode=mode;initPassage(b,p)}
    freeMode=mode==='free';
    renderStrip();updateUI();
  });
}
function navNext(){sndSwitch();switchTo('passage',nextPassage())}
function navPrev(){
  if(freeMode){sndSwitch();switchTo('passage',curHist());return}
  if(histIdx[lang]<=0){sndThunk();flashLCD('NO PREVIOUS');return}
  sndSwitch();switchTo('passage',prevPassage());
}
function toggleFree(){
  if(finishing)return;sndSwitch();
  if(!freeMode){freeMode=true;updateUI();switchTo('free',null)}
  else{freeMode=false;updateUI();switchTo('passage',curHist())}
}
function toggleLang(){
  if(finishing)return;sndSwitch();
  lang=lang==='ko'?'en':'ko';
  if(inputMode!==lang)setInputMode(lang);
  updateUI();switchTo('passage',freshPassage());
}
function toggleAuto(){sndSwitch();autoOn=!autoOn;updateUI()}

/* =========================================================
   statistics
   ========================================================= */
const normCmp=s=>s.replace(/\s+/g,' ');
function typoCount(b){
  const a=normCmp(b.typed.slice(0,b.completed?b.passageEnd:undefined));
  const p=normCmp(b.passage.t);
  if(!a.length)return 0;
  // 원문과의 편집 거리(원문의 남은 뒷부분은 무시)
  let prev=new Array(p.length+1);for(let j=0;j<=p.length;j++)prev[j]=j;
  for(let i=1;i<=a.length;i++){
    const row=new Array(p.length+1);row[0]=i;
    for(let j=1;j<=p.length;j++){
      row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===p[j-1]?0:1));
    }
    prev=row;
  }
  return Math.min(...prev);
}
/* 정확도(= 1 - 오타/비교한 글자 수)에 따른 등급: 80% 이상 / 60% 이상 / 40% 이상 / 20% 이상 / 20% 미만 */
const GRADES=['Perfection','Edit','Draft','Outline','Note'];
function gradeOf(acc){return acc>=80?GRADES[0]:acc>=60?GRADES[1]:acc>=40?GRADES[2]:acc>=20?GRADES[3]:GRADES[4]}
/* 통계는 사용자가 친 글자(block.typed)만 사용 — 출처·구분선·기록 등 자동 입력은 typed에 들어가지 않음 */
function computeStats(){
  const used=blocks.filter(b=>b.typed.length>0);
  let para=0,sent=0,word=0,typo=0,cmp=0;
  const hasLetter=s=>/[\p{L}\p{N}]/u.test(s);
  for(const b of used){
    const paras=b.typed.split(/\n[ \t]*\n/).map(s=>s.trim()).filter(hasLetter);
    para+=paras.length;
    for(const p of paras){
      const segs=p.replace(/\n/g,' ').match(/[^.!?。]+(?:[.!?。]+["'”’)\]]*|$)/g)||[];
      sent+=segs.filter(hasLetter).length;
    }
    word+=(b.typed.match(/\S+/g)||[]).filter(hasLetter).length;
    if(b.mode==='passage'&&b.passage){
      typo+=typoCount(b);
      cmp+=normCmp(b.typed.slice(0,b.completed?b.passageEnd:undefined)).length;
    }
  }
  // 원문과 비교한 글자가 없으면(자유 형식만) 오타 0 → 100%
  const acc=cmp?Math.max(0,Math.round((1-typo/cmp)*100)):100;
  return{para,sent,word,block:used.length,typo,acc,grade:gradeOf(acc)};
}

/* =========================================================
   UI rendering
   ========================================================= */
function buildGrille(){
  const g=$('#grille');
  for(let i=0;i<SLOTS;i++){const s=document.createElement('div');s.className='slot';s.innerHTML='<i></i>';g.appendChild(s);slots.push(s)}
}
function progressIdx(){
  const b=curBlock;if(!b||b.mode!=='passage')return 0;
  const L=b.passage.t.length;if(b.completed)return L;
  const sg=b.segs[b.seg];
  const lt=b.typed.length-b.segTyped0+(compItem&&compItem.t==='user'?1:0);
  return Math.min(sg.e,sg.s+lt);
}
let stripStart=0;
/* 문구 창: 현재 줄 조각만 표시. 각 글자는 종이의 인쇄 칸 바로 위에 놓인다 */
function renderStrip(){
  const inner=$('#rulerInner'),info=$('#segInfo');inner.innerHTML='';stripSpans=[];
  inner.style.transform='translateX('+(BAR_PAPER_X+ML)+'px)';
  const b=curBlock;
  if(!b||b.mode!=='passage'){
    info.textContent='';
    inner.innerHTML='<div class="rfree" style="left:0">FREE FORM — 자유 형식</div>';
    return;
  }
  const p=b.passage;
  if(b.completed){
    info.textContent='END';
    const s=document.createElement('div');s.className='rsrc';s.style.left='0';
    s.textContent='— '+p.title+' · '+p.author+' · '+p.page;inner.appendChild(s);return;
  }
  const sg=b.segs[b.seg];stripStart=sg.s;
  info.textContent=(b.seg+1)+'/'+b.segs.length;
  let x=b.segStartCol*CW;
  const frag=document.createDocumentFragment();
  for(let i=sg.s;i<sg.e;i++){
    const ch=p.t[i],w=isWide(ch)?2:1;
    const s=document.createElement('span');s.className='rc';
    s.textContent=ch;s.style.left=x+'px';s.style.width=(w*RCW)+'px';
    frag.appendChild(s);stripSpans.push(s);x+=w*RCW;
  }
  if(b.seg<b.segs.length-1){
    const s=document.createElement('span');s.className='rc nl';s.style.left=x+'px';s.style.width=(2*RCW)+'px';s.textContent='↵';
    frag.appendChild(s);
  }
  inner.appendChild(frag);
  updateStrip();
}
function updateStrip(){
  if(!curBlock||curBlock.mode!=='passage'||curBlock.completed)return;
  const k=progressIdx()-stripStart;
  for(let i=0;i<stripSpans.length;i++){stripSpans[i].classList.toggle('done',i<k);stripSpans[i].classList.toggle('cur',i===k)}
}
function updateLEDs(){
  const b=curBlock;let f=0;
  if(powerOn&&b&&b.mode==='passage')f=progressIdx()/b.passage.t.length;
  const x=f*SLOTS;
  slots.forEach((s,i)=>s.style.setProperty('--lv',Math.max(0,Math.min(1,x-i)).toFixed(3)));
}
function flashLCD(msg,ms){lcdMsg=msg;clearTimeout(lcdTimer);lcdTimer=setTimeout(()=>{lcdMsg=null;updateLCD()},ms||1200);updateLCD()}
/* LCD: 왼쪽 = 현재 필사 문구 정보(언어·번호·작품·저자·위치), 오른쪽 = 진행률
   잠깐 띄우는 안내(flashLCD)는 왼쪽 정보 자리에 표시. 전원이 꺼지면 빈 화면 */
const lcdMain=$('#lcdMain'),lcdSide=$('#lcdSide');
/* 3D 화면의 2줄 LCD용 상태: l1=언어·번호·작품, l2=저자·위치(또는 안내 메시지), side=진행률 */
let lcdState={on:true,l1:'',l2:'',side:''};
function updateLCD(){
  const b=curBlock;
  if(!powerOn||!b){lcdMain.textContent='';lcdSide.textContent='';lcdState={on:false,l1:'',l2:'',side:''};return}
  let l1,l2,side;
  if(b.mode==='passage'){
    const p=b.passage;
    l1=(lang==='ko'?'KOR':'ENG')+' '+pad(histIdx[lang]+1,2)+'  '+p.title;l2=p.author+' · '+p.page;
    side=b.completed?'DONE':pad(Math.round(progressIdx()/p.t.length*100),3)+'%';
  }else{l1='FREE FORM';l2='자유 형식';side='----'}
  if(lcdMsg)l2=lcdMsg;
  if(busy)side='PRINT';
  lcdMain.textContent=lcdMsg?lcdMsg:l1+' · '+l2;lcdSide.textContent=side;
  lcdState={on:true,l1,l2,side};
}
function updateUI(){
  updateLCD();updateLEDs();updateStrip();moveHammer();
  if(KEYEL.Lang)KEYEL.Lang.classList.toggle('on',inputMode==='ko');
  if(KEYEL.CapsLock)KEYEL.CapsLock.classList.toggle('latched',caps);
  ['ShiftLeft','ShiftRight'].forEach(c=>KEYEL[c]&&KEYEL[c].classList.toggle('latched',sticky));
  $('#swAuto').classList.toggle('down',!autoOn);$('#swAuto').classList.toggle('lit',autoOn);
  $('#swLang').classList.toggle('down',lang==='en');
  $('#swFree').classList.toggle('down',!freeMode);$('#swFree').classList.toggle('lit',freeMode);
  $('#envelope').classList.toggle('open',$('#recOverlay').classList.contains('show'));
  $('#power').classList.toggle('on',powerOn);machineEl.classList.toggle('power-off',!powerOn);
}
/* 전원: 꺼져 있으면 타자·FINISH·문구 변경·FREE/KOR 스위치가 동작하지 않고 LCD·LED·문구창이 꺼짐
   (볼륨 다이얼, AUTO 스위치, RECORD 봉투는 그대로 동작). 인쇄 중에는 끌 수 없음 */
let powerOn=true;
const machineEl=document.querySelector('.machine');
function sndPower(on){tone({f:on?140:110,f2:60,dur:.09,g:.4});burst({f:2600,dur:.025,g:.45,q:2});if(on)tone({t:.12,f:1320,dur:.06,g:.08,type:'sine'})}
function togglePower(){
  if(busy||finishing){sndThunk();flashLCD('WAIT: PRINTING',1200);return}
  powerOn=!powerOn;sndPower(powerOn);
  if(powerOn)flashLCD('POWER ON',900);else{lcdMsg=null;clearTimeout(lcdTimer)}
  updateUI();
}

/* =========================================================
   real keyboard
   ========================================================= */
const PASS_CODES=['ShiftLeft','ShiftRight','CapsLock','Enter','Space','Backspace','Tab','ArrowLeft','ArrowRight','Lang'];
function mapCode(e){
  let code=e.code;
  if(code==='NumpadEnter')code='Enter';
  if(code==='Lang1'||code==='AltRight'||e.key==='HangulMode')code='Lang';
  if(code==='Delete')code='Backspace';
  return code;
}
document.addEventListener('keydown',e=>{
  if(overlayOpen){if(e.key==='Escape')closeOverlays();return}
  if(e.ctrlKey||e.metaKey||(e.altKey&&e.code!=='AltRight'))return;
  const code=mapCode(e);
  if(code==='Lang2'||e.key==='HanjaMode')return;
  if(!KEYEL[code]&&!PASS_CODES.includes(code))return;
  e.preventDefault();actx();
  if(e.getModifierState)caps=e.getModifierState('CapsLock');
  keyDown(code);
  if(code==='ShiftLeft'||code==='ShiftRight'||code==='CapsLock'){updateUI();return}
  if(e.repeat&&code!=='Backspace')return;
  userPress(code,e.shiftKey);
});
document.addEventListener('keyup',e=>{const code=mapCode(e);keyUp(code);if(e.getModifierState&&code==='CapsLock'){caps=e.getModifierState('CapsLock');updateUI()}});
window.addEventListener('blur',()=>Object.keys(KEYEL).forEach(keyUp));

function userPress(code,shift){
  if(!powerOn)return;
  if(code==='Finish'){finish();return}
  if(overlayOpen||finishing)return;
  const nav=code==='ArrowLeft'||code==='ArrowRight';
  if(busy&&!nav)return;
  ink='user';press(code,shift);
}

/* =========================================================
   finish sequence
   ========================================================= */
function fmtDate(d){return d.getFullYear()+'.'+pad(d.getMonth()+1,2)+'.'+pad(d.getDate(),2)}
function fmtTime(d){return pad(d.getHours(),2)+':'+pad(d.getMinutes(),2)}
function finish(){
  if(finishing)return;
  if(busy){sndThunk();flashLCD('WAIT: PRINTING',1200);return}
  ink='user';commitComp();
  if(!blocks.some(b=>b.typed.length>0)){sndThunk();flashLCD('NOTHING TYPED',1500);return}
  finishing=true;sndSwitch();
  enqueue(async()=>{
    // 1. 작업 종료 → 기록 확정
    await sleep(150);
    const now=new Date();const start=sheetStart||now;const st=computeStats();
    // 2~3. 해머가 왼쪽 끝→오른쪽 끝으로 "-" 줄을 긋는다
    await drawRule('record');
    // 4~6. 최종 기록 통계 자동 작성
    ink='record';
    const L=(s)=>s.padEnd(11,' ');
    // 통계 4줄 → 빈 줄 → Grade → "-" 줄 → 날짜·시간 (Typo는 종이에 찍지 않음, 등급 계산에만 사용)
    const rows=[L('Paragraph')+st.para,L('Sentence')+st.sent,L('Word')+st.word,L('Block')+st.block];
    await typeText(rows.join('\n')+'\n\n'+L('Grade')+st.grade+'\n',30);
    await drawRule('record');
    ink='record';
    await typeText([L('Date')+fmtDate(now),L('Start')+fmtTime(start),L('End')+fmtTime(now)].join('\n')+'\n',30);
    ink='user';markHot(null);
    const rec=snapshot(st,now,start);saveRecord(rec);
    await sleep(350);
    // 7. 절단: 절단음과 함께 해머가 왼쪽 끝→오른쪽 끝으로 한 번 지나감
    await cutSweep(1.0);
    // 8. 해머 줄에서 잘린 종이(아래에도 절취흔)가 위로 빠지고,
    //    절단선 바로 아래 이어져 있던 새 종이(위쪽 절취흔)가 올라옴
    const {old,cutY}=cutPaper();
    newSheet(cutY-SCALLOP);
    sndTear();await tearSheet(old);
    await feedSheet();
    // 9. 새 종이 서명 아래 "-" 줄을 다른 자동 입력과 똑같이 타이핑 → 첫 타자 줄(TOP)로 이동
    await sleep(150);
    await drawRule('sep');
    while(cur.line<TOP){lineFeed();await sleep(160)}
    ink='user';markHot(null);updateUI();
    // 10. 모든 모션이 끝난 뒤 결과창 표시
    await sleep(200);
    showResult(rec,null);
    finishing=false;updateUI();
  });
}
const SCALLOP=9, CUT_OFF=7;   // 절취흔 높이, 절단선(해머 갈래 끝) 위치 보정
async function cutSweep(dur){
  hammer.style.transition='left .2s ease-out,width .1s';setHammer(0,1);await sleep(230);
  sndCut(dur);
  hammer.style.transition='left '+dur+'s linear,width .1s';setHammer(COLS-1,1);
  await sleep(dur*1000+80);
}
/* 현재 종이를 해머 줄에서 잘라낸 사본(아래쪽 절취흔)으로 만들어 위에 얹음 */
function cutPaper(){
  const top=paperY(), cutY=PW_H-LINE_GAP+CUT_OFF;
  const old=paperEl.cloneNode(true);old.removeAttribute('id');
  old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  old.classList.add('sheet','cut');
  old.style.transition='none';old.style.height=(cutY-top)+'px';old.style.transform='translateY('+top+'px)';
  paperEl.parentNode.appendChild(old);
  return {old,cutY};
}
function timeRange(r){return r.startStr?r.startStr+'-'+r.timeStr:r.timeStr}   // 예전 기록은 끝난 시각만 있음
function snapshot(st,now,start){
  // 서명과 위치를 맞추기 위해 위쪽 빈 줄은 지우지 않음 (sig:1 → 결과창에서 종이와 같은 위치로 배치)
  let lines=doc.lines.map(l=>l.filter(it=>it.ch!==' ').sort((a,b)=>a.col-b.col).map(it=>[it.col,it.ch,it.w]));
  while(lines.length&&!lines[lines.length-1].length)lines.pop();
  return{id:Date.now(),iso:now.toISOString(),dateStr:fmtDate(now),startStr:fmtTime(start),timeStr:fmtTime(now),sig:1,stats:st,lines};
}
async function tearSheet(old){
  const h=old.offsetHeight;
  old.style.transition='transform .9s cubic-bezier(.55,0,.85,.35)';
  old.style.transform='translateY('+(-h-80)+'px)';
  await sleep(950);old.remove();
}
/* 새 종이: 위쪽 절취흔이 절단선에 맞물린 위치(y)에 대기 */
function newSheet(y){
  paperEl.style.transition='none';
  newDoc(false);blocks=[];sheetStart=null;
  curBlock=makeBlock('passage',freshPassage());blocks.push(curBlock);freeMode=false;
  paperEl.style.transform='translateY('+y+'px)';void paperEl.offsetHeight;
  hammer.style.transition='left .6s ease-in-out,width .1s';   // 해머는 천천히 왼쪽으로 복귀
  setInputMode(lang);renderStrip();updateUI();
}
/* 새 종이를 첫 줄 위치까지 끌어올림 */
async function feedSheet(){
  paperEl.style.transition='transform .9s cubic-bezier(.25,.7,.3,1)';positionPaper();
  await sleep(950);
  paperEl.style.transition='';hammer.style.transition='';
}

/* =========================================================
   result window
   ========================================================= */
function stampSVG(rec){
  const no=String(rec.id).slice(-4);
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 200" width="170" height="170">'+
  '<defs><filter id="inkf" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/>'+
  '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.0" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>'+
  '<path id="ring" d="M100,100 m-71,0 a71,71 0 1,1 142,0 a71,71 0 1,1 -142,0"/></defs>'+
  '<g filter="url(#inkf)" fill="#c2410c" stroke="#c2410c">'+
  '<circle cx="100" cy="100" r="94" fill="none" stroke-width="5"/><circle cx="100" cy="100" r="86" fill="none" stroke-width="1.6"/><circle cx="100" cy="100" r="56" fill="none" stroke-width="1.6"/>'+
  '<text stroke="none" font-family="Courier New,Courier,monospace" font-size="14" font-weight="700" letter-spacing="2.2"><textPath href="#ring" xlink:href="#ring">COPYIST TYPEWRITER * TRANSCRIPTION *</textPath></text>'+
  '<text x="100" y="96" text-anchor="middle" stroke="none" font-family="Courier New,Courier,monospace" font-weight="700" font-size="25">COPIED</text>'+
  '<text x="100" y="117" text-anchor="middle" stroke="none" font-family="Courier New,Courier,monospace" font-weight="700" font-size="13">'+esc(rec.dateStr)+'</text>'+
  '<text x="100" y="135" text-anchor="middle" stroke="none" font-family="Courier New,Courier,monospace" font-size="11">* No.'+no+' *</text>'+
  '</g></svg>';
}
/* 위쪽 절취흔 + 몸통 + 아래쪽 절취흔(위쪽의 상하 대칭) */
const SCALLOP_MASK='radial-gradient(circle at 50% 0,transparent 8.46px,#000 8.9px),linear-gradient(#000,#000),radial-gradient(circle at 50% 100%,transparent 8.46px,#000 8.9px)';
const RESULT_CSS=
  '*{box-sizing:border-box}body{margin:0;background:#5C715E;font-family:'+FONT+';color:#1f1d1b}'+
  '.bar{position:sticky;top:0;z-index:5;display:flex;gap:12px;align-items:center;padding:12px 20px 16px;background:#D4BD9C;box-shadow:0 4px 14px rgba(0,0,0,.25)}'+
  '.bar .t{color:#6f5d45;font-size:13px;letter-spacing:1.5px;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'+
  '.bar button{font-family:inherit;font-size:13px;letter-spacing:1.5px;padding:10px 18px;border:none;border-radius:20px;cursor:pointer;white-space:nowrap;color:#4a4036;background:#FFF6ED;box-shadow:0 5px 0 #D9D9D9}'+
  '.bar button:active{transform:translateY(4px);box-shadow:0 1px 0 #D9D9D9}'+
  '.bar button.p{color:#fff;background:#FA7831;box-shadow:0 5px 0 #A45525}'+
  '.bar button.p:active{box-shadow:0 1px 0 #A45525}'+
  '.wrap{padding:32px 0 40px;display:flex;justify-content:center}#fit{position:relative;flex:none}'+
  '#sheet{position:absolute;left:0;top:0;transform-origin:0 0;width:'+PAPER_W+'px;background:#FFFAF7;filter:drop-shadow(0 12px 22px rgba(0,0,0,.3));'+
    '-webkit-mask-image:'+SCALLOP_MASK+';-webkit-mask-size:23.69px 9px,100% calc(100% - 18px),23.69px 9px;-webkit-mask-position:-4px 0,0 9px,-4px 100%;-webkit-mask-repeat:repeat-x,no-repeat,repeat-x;'+
    'mask-image:'+SCALLOP_MASK+';mask-size:23.69px 9px,100% calc(100% - 18px),23.69px 9px;mask-position:-4px 0,0 9px,-4px 100%;mask-repeat:repeat-x,no-repeat,repeat-x}'+
  '.ch{position:absolute;height:'+LH+'px;line-height:'+LH+'px;text-align:center;font-size:'+FS+'px;white-space:pre}'+
  '#sig{position:absolute;left:'+ML+'px;top:'+SIG_TOP+'px;height:'+SIG_H+'px}#sig svg{display:block}'+
  '#stamp{position:absolute;right:64px;bottom:40px;width:170px;height:170px;transform:rotate(-14deg);opacity:.9;mix-blend-mode:multiply}'+
  '@media print{body{background:none}.bar{display:none}.wrap{padding:0}#fit{width:auto!important;height:auto!important}#sheet{position:relative;transform:none!important;filter:none;zoom:.88}@page{margin:0}}';

function resultHTML(rec){
  const data=JSON.stringify(rec).replace(/</g,'\\u003c');
  const C=JSON.stringify({CW,LH,FS,ML,PAPER_W,TOPPAD:2*LH,FONT,SIG_TOP,SIG_W,SIG_H});
  return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>Transcription Record · '+esc(rec.dateStr+' '+timeRange(rec))+'</title>'+FONT_LINK+
    '<style>'+RESULT_CSS+'</style></head><body>'+
    '<div class="bar"><span class="t">RECORD · '+esc(rec.dateStr+' '+timeRange(rec))+'</span>'+
    '<button class="p" id="bPng">SAVE PNG</button><button id="bTxt">SAVE TXT</button><button id="bPrint">PRINT / PDF</button><button id="bClose">CLOSE</button></div>'+
    '<div class="wrap"><div id="fit"><div id="sheet">'+(rec.sig?'<div id="sig">'+SIG_SVG+'</div>':'')+'<div id="lines"></div><div id="stamp">'+stampSVG(rec)+'</div></div></div></div>'+
    '<script>var REC='+data+';var C='+C+';('+resultScript.toString()+')();<\/script></body></html>';
}
/* 결과창 안에서 실행되는 코드 (문자열로 직렬화되어 삽입됨) */
function resultScript(){
  var R=REC,c=C,sheet=document.getElementById('sheet'),box=document.getElementById('lines');
  function op(i,k){var x=Math.sin(i*12.9898+k*78.233)*43758.5453;return 0.82+(x-Math.floor(x))*0.18}
  if(R.sig)c.TOPPAD=0;   // 서명이 있는 기록: 줄 위치를 타자기 종이와 똑같이
  var H=c.TOPPAD+R.lines.length*c.LH+260;sheet.style.height=H+'px';
  // 창 크기에 맞춰 종이 전체(글자·서명·도장)를 같은 비율로 축소 (확대는 하지 않음)
  // 너비는 항상 맞추고, 높이는 한 화면에 들어오게 맞추되 너무 작아지지 않게 0.55배까지만
  var fitEl=document.getElementById('fit'),barEl=document.querySelector('.bar');
  function fitSheet(){
    var aw=document.documentElement.clientWidth-40,ah=window.innerHeight-barEl.offsetHeight-72;
    var s=Math.min(1,aw/c.PAPER_W,Math.max(ah/H,0.55));
    sheet.style.transform=s<1?'scale('+s+')':'';
    fitEl.style.width=(c.PAPER_W*s)+'px';fitEl.style.height=(H*s)+'px';
  }
  fitSheet();window.addEventListener('resize',fitSheet);
  R.lines.forEach(function(ln,i){ln.forEach(function(it){
    var s=document.createElement('span');s.className='ch';s.textContent=it[1];
    s.style.left=(c.ML+it[0]*c.CW)+'px';s.style.top=(c.TOPPAD+i*c.LH)+'px';s.style.width=(it[2]*c.CW)+'px';s.style.opacity=op(i,it[0]);
    box.appendChild(s);
  })});
  var base='typewriter-'+R.dateStr.replace(/\./g,'')+'-'+R.timeStr.replace(':','');
  function dl(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500)}
  function toText(){
    return R.lines.map(function(ln){var s='',w=0;ln.forEach(function(it){while(w<it[0]){s+=' ';w++}s+=it[1];w+=it[2]});return s.replace(/\s+$/,'')}).join('\r\n')+'\r\n';
  }
  document.getElementById('bTxt').onclick=function(){dl(new Blob(['\ufeff'+toText()],{type:'text/plain;charset=utf-8'}),base+'.txt')};
  document.getElementById('bPrint').onclick=function(){window.print()};
  document.getElementById('bClose').onclick=function(){if(window.parent!==window)window.parent.postMessage({type:'tw-close'},'*');else window.close()};
  document.getElementById('bPng').onclick=function(){
    var btn=this;btn.disabled=true;
    (document.fonts?document.fonts.ready:Promise.resolve()).then(function(){
      var S=2,W=c.PAPER_W,cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;
      var g=cv.getContext('2d');g.scale(S,S);
      // 종이 + 위·아래 절취흔
      g.fillStyle='#FFFAF7';g.fillRect(0,0,W,H);
      g.globalCompositeOperation='destination-out';
      for(var x=-4+11.845;x<W+12;x+=23.69){g.beginPath();g.arc(x,0,8.46,0,Math.PI*2);g.fill();g.beginPath();g.arc(x,H,8.46,0,Math.PI*2);g.fill()}
      g.globalCompositeOperation='source-over';
      g.fillStyle='#1f1d1b';g.textAlign='center';g.textBaseline='middle';g.font=c.FS+'px '+c.FONT;
      R.lines.forEach(function(ln,i){ln.forEach(function(it){g.globalAlpha=op(i,it[0]);g.fillText(it[1],c.ML+it[0]*c.CW+it[2]*c.CW/2,c.TOPPAD+i*c.LH+c.LH/2+1)})});
      g.globalAlpha=1;
      function svgImg(sel,cb,noText){
        var el=document.querySelector(sel);if(!el){cb(null);return}
        if(noText){el=el.cloneNode(true);var t=el.querySelector('text');if(t)t.remove()}
        var img=new Image();img.onload=function(){cb(img)};img.onerror=function(){cb(null)};
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(el.outerHTML);
      }
      // 서명: 도형은 SVG 이미지로, 글자는 웹폰트가 적용되도록 캔버스에 직접
      svgImg('#sig svg',function(sig){
        if(sig){
          g.drawImage(sig,c.ML,c.SIG_TOP,c.SIG_W,c.SIG_H);
          var k=c.SIG_H/43.4;g.save();g.fillStyle='#231815';g.textAlign='left';g.textBaseline='alphabetic';
          g.font='800 '+(36*k)+'px "Big Shoulders Display","Arial Narrow",Impact,sans-serif';
          if('letterSpacing' in g)g.letterSpacing=(3.6*k)+'px';
          g.fillText('HAND WORK ORANGE',c.ML+66.01*k,c.SIG_TOP+32.4*k);g.restore();
        }
        svgImg('#stamp svg',function(img){
          if(img){
            g.save();g.globalAlpha=.9;g.globalCompositeOperation='multiply';
            g.translate(W-64-85,H-40-85);g.rotate(-14*Math.PI/180);g.drawImage(img,-85,-85,170,170);g.restore();
          }
          cv.toBlob(function(b){dl(b,base+'.png');btn.disabled=false},'image/png');
        });
      },true);
    });
  };
}
function showResult(rec,win){
  const html=resultHTML(rec);
  if(win&&!win.closed){
    try{win.document.open();win.document.write(html);win.document.close();win.focus();return}catch(_){}
  }
  const f=$('#rmFrame');f.srcdoc=html;$('#resultModal').classList.add('show');overlayOpen=true;
}
function openRecord(rec){
  let win=null;try{win=window.open('','_blank','width=980,height=1000')}catch(_){}
  showResult(rec,win);
}
window.addEventListener('message',e=>{if(e.data&&e.data.type==='tw-close')closeOverlays()});

/* ---------- records storage ---------- */
const MAX_RECORDS=10;   // 최근 10개까지만 보관
function loadRecords(){try{return JSON.parse(localStorage.getItem(STORE_KEY)||'[]').slice(0,MAX_RECORDS)}catch(_){return[]}}
function saveRecord(rec){
  const list=loadRecords();list.unshift(rec);
  while(list.length>MAX_RECORDS)list.pop();
  for(;;){try{localStorage.setItem(STORE_KEY,JSON.stringify(list));break}catch(_){if(list.length<=1)break;list.pop()}}
  updateEnvelope();
}
/* 배경 하단 RECORD 봉투: 저장된 기록 수 표시, 기록이 있으면 종이가 삐져나옴 */
function updateEnvelope(){
  const n=loadRecords().length;
  $('#envCount').textContent=pad(n,2)+' / '+MAX_RECORDS;
  $('#envelope').classList.toggle('has',n>0);
}
function openRecords(){
  actx();sndEnvelope();
  if($('#recOverlay').classList.contains('show')){closeOverlays();return}
  renderRecords();$('#recOverlay').classList.add('show');overlayOpen=true;updateUI();
}
function renderRecords(){
  const list=loadRecords(),box=$('#recList');
  if(!list.length){box.innerHTML='<div class="empty">아직 저장된 필사 기록이 없습니다.</div>';return}
  box.innerHTML='';
  list.forEach(r=>{
    const d=document.createElement('div');d.className='rec';
    d.innerHTML='<div class="m">'+esc(r.dateStr+' '+timeRange(r))+'<small>Paragraph '+r.stats.para+' · Sentence '+r.stats.sent+' · Word '+r.stats.word+' · Block '+r.stats.block+(r.stats.grade?' · Grade '+esc(r.stats.grade):' · Typo -'+r.stats.typo)+'</small></div>';
    const o=document.createElement('button');o.className='o';o.textContent='OPEN';o.onclick=()=>{closeOverlays();openRecord(r)};
    const x=document.createElement('button');x.textContent='DELETE';x.onclick=()=>{
      const l=loadRecords().filter(q=>q.id!==r.id);try{localStorage.setItem(STORE_KEY,JSON.stringify(l))}catch(_){}renderRecords();updateEnvelope();
    };
    d.appendChild(o);d.appendChild(x);box.appendChild(d);
  });
}
function closeOverlays(){
  $('#recOverlay').classList.remove('show');$('#resultModal').classList.remove('show');
  $('#rmFrame').srcdoc='';overlayOpen=false;updateUI();
}

/* =========================================================
   wiring & init
   ========================================================= */
function noFocus(el){el.addEventListener('pointerdown',e=>e.preventDefault())}
['#swFree','#swAuto','#swLang','#envelope','#power'].forEach(s=>noFocus($(s)));
$('#swFree').addEventListener('click',()=>{actx();if(powerOn)toggleFree()});
$('#swAuto').addEventListener('click',()=>{actx();toggleAuto()});
$('#swLang').addEventListener('click',()=>{actx();if(powerOn)toggleLang()});
$('#power').addEventListener('click',()=>{actx();togglePower()});

/* ---------- volume dial (OFF~100) ---------- */
const dial=$('#dial'),knobTop=$('#knobTop'),volEl=$('#vol');
for(let i=0;i<=10;i++){const t=document.createElement('span');t.className='tick'+(i%5===0?' major':'');t.style.transform='rotate('+(-135+27*i)+'deg)';dial.insertBefore(t,dial.firstChild)}
let lastVol=70;
function renderVol(){
  knobTop.style.transform='rotate('+(-135+volume*2.7)+'deg)';
  volEl.classList.toggle('mute',volume===0);volEl.classList.toggle('low',volume>0&&volume<50);
  dial.title='VOLUME '+volume;
}
function setVolume(v){
  v=Math.max(0,Math.min(100,Math.round(v)));if(v===volume)return;
  const wasOn=volume>0;volume=v;soundOn=v>0;if(v>0)lastVol=v;
  actx();if(master)master.gain.setTargetAtTime(masterLevel(),ac.currentTime,.02);
  if(wasOn!==soundOn)sndDialSwitch(); // 켜짐/꺼짐이 바뀔 때만 스위치 소리
  renderVol();flashLCD(v===0?'SOUND OFF':'VOLUME '+v,900);
}
let dialDrag=null;
dial.addEventListener('pointerdown',e=>{e.preventDefault();try{dial.setPointerCapture(e.pointerId)}catch(_){}dialDrag={x:e.clientX,y:e.clientY,v:volume}});
dial.addEventListener('pointermove',e=>{if(!dialDrag)return;setVolume(dialDrag.v+((e.clientX-dialDrag.x)-(e.clientY-dialDrag.y))*.6)});
const endDrag=()=>{dialDrag=null};
dial.addEventListener('pointerup',endDrag);dial.addEventListener('pointercancel',endDrag);
dial.addEventListener('wheel',e=>{e.preventDefault();setVolume(volume+(e.deltaY<0?5:-5))},{passive:false});
dial.addEventListener('dblclick',()=>setVolume(volume>0?0:lastVol));
renderVol();
$('#envelope').addEventListener('click',openRecords);
$('#recClose').addEventListener('click',closeOverlays);
$('#recOverlay').addEventListener('click',e=>{if(e.target.id==='recOverlay')closeOverlays()});
$('#resultModal').addEventListener('click',e=>{if(e.target.id==='resultModal')closeOverlays()});

function fit(){
  const st=$('#stage');st.style.transform='none';
  const s=Math.min(innerWidth/st.offsetWidth,innerHeight/st.offsetHeight);
  st.style.transform='scale('+s+')';
}
window.addEventListener('resize',fit);

buildKeyboard();buildGrille();
newDoc();
$('#sig').innerHTML=SIG_SVG;
curBlock=makeBlock('passage',freshPassage());blocks.push(curBlock);
positionPaper();renderStrip();setInputMode('ko');updateUI();updateEnvelope();fit();
if(document.fonts)document.fonts.ready.then(()=>{fit();updateStrip()});

/* ---------- 3D 화면(js/view3d.js)과의 연결 ----------
   3D 화면은 이 2D DOM을 상태의 원본으로 읽어 그대로 비추고(키 눌림, 스위치, 종이, 문구창 등),
   3D에서 누른 키·스위치·다이얼 입력은 아래 함수로 2D와 똑같이 처리한다. */
window.TW={
  KEYEL,ML,CW,LH,FS,FONT,SIG_SVG,SIG_TOP,SIG_W,SIG_H,PAPER_W,PW_H,LINE_GAP,
  vkDown,vkUp,setVolume,
  get volume(){return volume},get lastVol(){return lastVol},
  get powerOn(){return powerOn},get lcd(){return lcdState},get inputMode(){return inputMode},
  click(sel){const el=$(sel);if(el)el.click()}
};