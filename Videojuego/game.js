const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ---------- RESIZE ----------
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  render();
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ---------- ASSETS ----------
const backgrounds = {
  start: "images/aurora.png",
  select: "images/aurora.png",
  pilot: "images/cockpit.png",
  farmer: "images/farm.png",
  astronaut: "images/space.png",
  operator: "images/controlroom.png",
  kid: "images/playground.png"
};

const characters = [
  { name: "Pilot", img: "characters/pilot.png" },
  { name: "Farmer", img: "characters/farmer.png" },
  { name: "Astronaut", img: "characters/astronaut.png" },
  { name: "Operator", img: "characters/operator.png" },
  { name: "Kid", img: "characters/kid.png" }
];

const stories = {
  operator: [
    "Hmm... signals are fluctuating again.",
    "Wait, the readings from the solar observatory are off the charts!",
    "Could it be a solar storm? If it is, we have to protect the grid!",
    "Should I alert the power company or wait for confirmation?"
  ],
  kid: [
    "Wow! The sky is glowing green and purple!",
    "Dad says it’s something called an aurora... is it dangerous?",
    "He said it comes from the Sun! But how can light travel that far?",
    "Maybe I should look it up when I get home."
  ],
  pilot: [
    "Everything looks calm up here... wait, what’s happening with the navigation?",
    "The communication’s flickering — could this be space weather?",
    "I need to decide: stay the course or turn around?"
  ],
  farmer: [
    "Strange, my GPS stopped working again.",
    "Didn’t they say solar storms can mess with satellites?",
    "I better record this data before I lose connection completely."
  ],
  astronaut: [
    "Mission log: solar activity increasing rapidly.",
    "Shields are holding, but communication delay’s growing.",
    "Should I contact ground control now or wait until the signal stabilizes?"
  ]
};

// ---------- GAME STATE ----------
let gameState = "start";
let selectedCharacter = null;
let storyIndex = 0;
let characterBoxes = [];
let storyText = "";
let fullText = "";
let charIndex = 0;
let typing = false;
let choices = [];
let selectedChoice = null;
let showFact = false;

// ---------- AUDIO ----------
let bgMusic = new Audio("sounds/menu.mp3");
bgMusic.loop = true;
let typeBlip = new Audio("sounds/type.mp3");

// ---------- HELPERS ----------
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject("Failed to load: " + src);
    img.src = src;
  });
}

async function drawBackground(scene) {
  try {
    const bg = await loadImage(backgrounds[scene]);
    ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
  } catch (e) {
    console.error(e);
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function drawButton(text, x, y, w, h) {
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#fff";
  ctx.font = "24px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, x + w / 2, y + h / 1.6);
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const testWidth = context.measureText(testLine).width;
    if (testWidth > maxWidth && n > 0) {
      context.fillText(line, x, y);
      line = words[n] + " ";
      y += lineHeight;
    } else line = testLine;
  }
  context.fillText(line, x, y);
}

// ---------- TYPEWRITER ----------
function startTyping(text, cb) {
  fullText = text;
  storyText = "";
  charIndex = 0;
  typing = true;

  function typeStep() {
    if (charIndex < fullText.length) {
      storyText += fullText[charIndex];
      charIndex++;
      typeBlip.currentTime = 0;
      typeBlip.play().catch(() => {});
      render();
      setTimeout(typeStep, 30);
    } else {
      typing = false;
      if (cb) cb();
    }
  }
  typeStep();
}

// ---------- DRAW FUNCTIONS ----------
async function drawStartScreen() {
  await drawBackground("start");
  const w = 200, h = 60;
  const x = canvas.width / 2 - w / 2;
  const y = canvas.height * 0.8;
  drawButton("Start Game", x, y, w, h);
}

async function drawCharacterSelect() {
  await drawBackground("select");
  ctx.font = "32px monospace";
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText("Choose Your Character", canvas.width / 2, 80);

  characterBoxes = [];
  const spacing = canvas.width / (characters.length + 1);
  const size = Math.min(canvas.width / 10, 120);

  for (let i = 0; i < characters.length; i++) {
    const ch = characters[i];
    try {
      const img = await loadImage(ch.img);
      const x = spacing * (i + 1) - size / 2;
      const y = canvas.height / 2 - size / 2;
      ctx.drawImage(img, x, y, size, size);
      ctx.fillText(ch.name, x + size / 2, y + size + 40);
      characterBoxes.push({ name: ch.name, x, y, w: size, h: size });
    } catch (e) { console.error(e); }
  }
}

async function drawDialogue() {
  await drawBackground(selectedCharacter.name.toLowerCase());

  const boxHeight = canvas.height * 0.25;
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, canvas.height - boxHeight, canvas.width, boxHeight);

  try {
    const icon = await loadImage(selectedCharacter.img);
    const iconSize = boxHeight * 0.6;
    ctx.drawImage(icon, 30, canvas.height - boxHeight + 30, iconSize, iconSize);
  } catch (e) { console.error(e); }

  ctx.fillStyle = "#fff";
  ctx.font = "20px monospace";
  ctx.textAlign = "left";
  wrapText(ctx, storyText, 160, canvas.height - boxHeight + 50, canvas.width - 190, 26);

  if (choices.length > 0) {
    for (let i = 0; i < choices.length; i++) {
      drawButton(choices[i].text, canvas.width / 2 - 200, 150 + i * 80, 400, 60);
    }
  }
}

async function drawFactScreen() {
  await drawBackground(selectedCharacter.name.toLowerCase());
  ctx.fillStyle = "rgba(0,0,0,0.8)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#fff";
  ctx.font = "24px monospace";
  ctx.textAlign = "center";
  ctx.fillText(storyText, canvas.width / 2, canvas.height / 2);

  drawButton("OK", canvas.width / 2 - 100, canvas.height * 0.75, 200, 60);
}

async function drawEndScreen() {
  await drawBackground("start");
  ctx.fillStyle = "#fff";
  ctx.font = "28px monospace";
  ctx.textAlign = "center";
  ctx.fillText("The End — Thank you for playing!", canvas.width / 2, canvas.height / 2);
  drawButton("Play Again", canvas.width / 2 - 100, canvas.height * 0.75, 200, 60);
}

// ---------- INTERACTION ----------
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (gameState === "start") {
    const btnX = canvas.width / 2 - 100;
    const btnY = canvas.height * 0.8;
    if (x > btnX && x < btnX + 200 && y > btnY && y < btnY + 60) {
      gameState = "select";
      bgMusic.play();
      render();
    }
  } else if (gameState === "select") {
    for (const box of characterBoxes) {
      if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) {
        selectedCharacter = characters.find(c => c.name === box.name);
        storyIndex = 0;
        choices = [];
        startTyping(stories[selectedCharacter.name.toLowerCase()][0], () => {
          if(storyIndex === stories[selectedCharacter.name.toLowerCase()].length-1){
            choices = [
              { text: "Option 1", explanation: "Correct! During a solar storm, high-energy particles increase radiation and can delay communications. Contacting ground control immediately lets them give instructions on shielding and adjusting your orbit, keeping the spacecraft and crew safe." },
              { text: "Option 2", explanation: "This is why Option 2 works." }
            ];
            render();
          }
        });
        gameState = "story";
        render();
      }
    }
  } else if (gameState === "story") {
    if(typing) return;

    if(choices.length > 0){
      choices.forEach((choice,i)=>{
        if(x>canvas.width/2-200 && x<canvas.width/2+200 && y>150+i*80 && y<210+i*80){
          selectedChoice = choice;
          storyText = choice.explanation;
          choices = [];
          showFact = true;
          render();
        }
      });
    } else if(showFact){
      showFact = false;
      gameState = "end";
      render();
    } else {
      storyIndex++;
      if(storyIndex < stories[selectedCharacter.name.toLowerCase()].length){
        startTyping(stories[selectedCharacter.name.toLowerCase()][storyIndex], () => {
          if(storyIndex === stories[selectedCharacter.name.toLowerCase()].length-1){
            choices = [
              { text: "Option 1", explanation: "Correct! During a solar storm, high-energy particles increase radiation and can delay communications. Contacting ground control immediately lets them give instructions on shielding and adjusting your orbit, keeping the spacecraft and crew safe." },
              { text: "Option 2", explanation: "This is why Option 2 works." }
            ];
            render();
          }
        });
      } else {
        gameState = "end";
        render();
      }
    }
  } else if (gameState === "end") {
    const btnX = canvas.width / 2 - 100;
    const btnY = canvas.height * 0.75;
    if(x > btnX && x < btnX + 200 && y > btnY && y < btnY + 60){
      gameState = "start";
      selectedCharacter = null;
      storyIndex = 0;
      storyText = "";
      choices = [];
      render();
    }
  }
});

// ---------- RENDER ----------
async function render() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  switch(gameState){
    case "start": await drawStartScreen(); break;
    case "select": await drawCharacterSelect(); break;
    case "story": 
      if(showFact) await drawFactScreen();
      else await drawDialogue(); 
      break;
    case "end": await drawEndScreen(); break;
  }
}

render();