(function (global) {
  // Cast. "me" is the player's lead partner. Rook's partner Vex grows with the story.
  const CAST = {
    n: { name: "" },
    rook: { name: "Rook", color: "#c49bff", face: "R" },
    jiji: { name: "Jijimon", color: "#ffcf8a", mon: "jijimon" },
    huck: { name: "Huckmon", color: "#ff8f8f", mon: "huckmon" },
    gankoo: { name: "Gankoomon", color: "#ffb36b", mon: "gankoomon" },
    leo: { name: "Leomon", color: "#ffd36b", mon: "leomon" },
    null: { name: "NULL", color: "#ff4f7a", face: "∅" },
    luce: { name: "Lucemon", color: "#f4f0ff", mon: "lucemon" },
    luce2: { name: "Lucemon", color: "#d9a0ff", mon: "lucemonchaosmode" },
    me: { name: "{me}", color: "#5dffc2", mon: "me" },
    vex: { name: "Vex", color: "#ff9d6b", mon: "vex" },
    boss: { name: "{boss}", color: "#ff6b81", mon: "boss" },
    alpha: { name: "Alphamon", color: "#e8d27a", mon: "alphamon" },
    omni: { name: "Omnimon", color: "#bfe3ff", mon: "omnimon" },
    gallant: { name: "Gallantmon", color: "#ff7a7a", mon: "gallantmon" },
    jes: { name: "Jesmon", color: "#ff9a9a", mon: "jesmon" },
    imp: { name: "Imperialdramon", color: "#fff0b0", mon: "imperialdramonpaladinmode" },
    susa: { name: "Susanoomon", color: "#ffd700", mon: "susanomon" },
    abyss: { name: "Abbadomon", color: "#ff3b5c", mon: "abbadomon" },
    core: { name: "NULL", color: "#ff3b5c", mon: "abbadomoncore" },
    nega: { name: "???", color: "#aaaaaa", mon: "negamon" },
  };

  // Each beat: [speaker, text, effect, cast override]. {me} is the lead's name.
  // Effects: shake, flash, red, glitch, dark, gold, boom, rise.
  const S = (at, title, kicker, beats, pre) => ({ id: (pre ? "pre" : "s") + at, at, pre: !!pre, title, kicker, beats });

  const SCENES = [
    S(0, "The Last Egg", "Prologue", [
      ["n", "The Digital World is being deleted. One island at a time.", "glitch"],
      ["null", "PURGE AT 87 PERCENT. ALL REMAINING DATA WILL BE RETURNED TO ZERO.", "red"],
      ["n", "In the static at the edge of File Island, a single egg is still glowing."],
      ["me", "...You found me. I thought nobody was left.", "flash"],
      ["jiji", "Ho ho! So the old prophecy had one more page. Welcome, Tamer. That light chose you."],
      ["rook", "Great. Another rookie. Try not to get deleted before lunch.", "shake"],
      ["vex", "Rook, be nice. ...Actually, don't. This is more fun."],
      ["rook", "Name's Rook. This is Vex. Devimon holds the first Core Key, and it's mine."],
      ["me", "We'll see about that!", "rise"],
    ]),
    S(1, "First Blood", "Chapter 1 · File Island", [
      ["n", "The corrupted guardian shatters, and green floods back across the grass.", "flash"],
      ["me", "Did you see that?! I actually did that!"],
      ["huck", "Not bad. Sloppy footwork, but not bad."],
      ["huck", "I'm training to be a Royal Knight. My master says the Virus isn't random. It's hunting something."],
      ["null", "ANOMALY DETECTED. TAMER SIGNATURE LOGGED.", "glitch"],
      ["me", "...I think it's hunting us."],
    ]),
    S(3, "The Burning Forest", "Chapter 1 · File Island", [
      ["n", "Half the forest vanishes in a single black pulse.", "boom"],
      ["rook", "Vex! VEX!", "shake"],
      ["vex", "I'm pinned! Go without—"],
      ["me", "Nobody gets left behind!", "rise"],
      ["n", "{me} tears through the collapsing code and drags Vex clear.", "flash"],
      ["rook", "...I had it handled."],
      ["vex", "You did not. Thank you, {me}."],
    ]),
    S(4, "Wings Over Infinity Mountain", "Boss · Devimon", [
      ["n", "The sky over Infinity Mountain splits open.", "dark"],
      ["boss", "So the little anomaly climbs all the way to my throne."],
      ["boss", "NULL promised me a world without weakness. Kneel, and I'll make your deletion quick."],
      ["rook", "Hey, ugly. There are two of us.", "shake"],
      ["me", "Three, counting the Tamer. Let's go!", "rise"],
    ], true),
    S(5, "The First Key", "Chapter 1 · Complete", [
      ["n", "Devimon dissolves into a storm of black feathers.", "boom"],
      ["n", "Where it stood, a shard of pure light hums in the air.", "gold"],
      ["jiji", "A Core Key! Six of them once held the Kernel shut. Gather them all and the world can be restored."],
      ["rook", "Keep it. I'll take the next one."],
      ["null", "KEY ONE COMPROMISED. ESCALATING.", "glitch"],
    ]),
    S(6, "The Drowned Archive", "Chapter 2 · Folder Coast", [
      ["n", "Beneath the waves of Folder Coast, the lights of a sunken city still blink."],
      ["leo", "Turn back, young ones. The sea remembers everyone it has swallowed."],
      ["huck", "Leomon! You're alive!"],
      ["leo", "For now. Something in the deep is wearing the faces of the lost."],
    ]),
    S(8, "Leomon's Stand", "Chapter 2 · Folder Coast", [
      ["n", "A wall of corrupted data rises a hundred meters over the shore.", "red"],
      ["leo", "Get to the lighthouse. I'll hold the tide."],
      ["huck", "You can't hold that alone!"],
      ["leo", "A warrior's job is to buy tomorrow for someone else. FIST OF THE BEAST KING!", "boom"],
      ["n", "Golden light punches a hole clean through the wave.", "gold"],
      ["leo", "...Still standing. Surprised? So am I. Now go!"],
    ]),
    S(9, "Voice From the Abyss", "Boss · Dragomon", [
      ["n", "The ocean drains away, revealing an eye the size of a city.", "dark"],
      ["boss", "GIVE... ME... THE LIGHT..."],
      ["vex", "That is way too many tentacles."],
      ["rook", "Then we cut them off one at a time!", "shake"],
    ], true),
    S(10, "The Second Key", "Chapter 2 · Complete", [
      ["n", "The abyss collapses and the sunken city rises, streaming seawater and light.", "gold"],
      ["n", "Inside the second Key, a memory plays: a small, lonely program asking to be let in.", "glitch", "negamon"],
      ["nega", "why did you lock me out", "glitch"],
      ["me", "Did anyone else hear that?"],
      ["rook", "...Yeah. I heard it."],
    ]),
    S(11, "City of Endless Signal", "Chapter 3 · Server Continent", [
      ["n", "Server Continent runs on a billion signals a second. Tonight every screen shows the same face.", "glitch"],
      ["luce", "Welcome, brave Tamers. I can guide you through this city."],
      ["vex", "Awfully convenient."],
      ["luce", "The world is cruel to those who refuse kindness."],
    ]),
    S(13, "Ambush at the Relay", "Chapter 3 · Server Continent", [
      ["n", "Every door in the relay tower slams shut.", "shake"],
      ["luce", "Did you really think I was helping you?", "red"],
      ["luce2", "NULL and I have an understanding. It erases the old world. I rule the new one.", "flash"],
      ["rook", "Vex. Now.", "rise"],
      ["n", "Vex erupts in a blaze of evolution and smashes a path through the tower wall.", "boom"],
      ["rook", "Run! We'll settle this later, feathers!"],
    ]),
    S(14, "The Iron Colossus", "Boss · Machinedramon", [
      ["n", "The skyline moves. It was never a skyline.", "shake"],
      ["boss", "TARGET ACQUIRED. GIGA CANNON CHARGING.", "red"],
      ["gankoo", "Oi! Pick on someone your own size!", "boom"],
      ["huck", "MASTER!"],
      ["gankoo", "I cracked its armor for you, kids. Finish the job!"],
    ], true),
    S(15, "Fall of the Colossus", "Chapter 3 · Complete", [
      ["n", "Machinedramon topples through six city blocks in a cascade of fire.", "boom"],
      ["gankoo", "Hah! Drinks are on me. Third Key's yours."],
      ["n", "The Key shows another memory: engineers sealing a frightened program behind six locks.", "glitch", "negamon"],
      ["nega", "i only wanted to be remembered"],
      ["rook", "NULL... was abandoned?"],
    ]),
    S(16, "The Clockwork Wastes", "Chapter 4 · Gear Savannah", [
      ["n", "Gears the size of mountains grind across the savannah. Time here runs wrong."],
      ["jiji", "Careful. In this place, a single step can cost you a year."],
      ["n", "Thin red strings drift down from the clouds and wrap around Vex.", "red"],
      ["vex", "Rook... I can't... stop...", "glitch"],
    ]),
    S(18, "Cut the Strings", "Chapter 4 · Gear Savannah", [
      ["n", "Vex turns, eyes burning red, and levels an attack at Rook.", "red"],
      ["rook", "I'm not fighting you. You hear me? I'm not!"],
      ["me", "Then I'll hold Vex. You cut the strings!"],
      ["n", "Rook leaps into the storm of threads with nothing but a shard of broken code.", "rise"],
      ["rook", "GIVE. ME. BACK. MY. PARTNER!", "flash"],
      ["vex", "...Rook? You idiot. You could have died.", "gold"],
    ]),
    S(19, "The Puppet Master", "Boss · Piedmon", [
      ["boss", "Bravo! What a touching second act. Shall we begin the finale?", "dark"],
      ["boss", "I've turned a thousand heroes into keychains. You'll match nicely."],
      ["rook", "You touched my partner.", "shake"],
      ["vex", "Our turn to pull the strings.", "rise"],
    ], true),
    S(20, "Curtain Call", "Chapter 4 · Complete", [
      ["n", "Piedmon's circus folds in on itself like burning paper.", "boom"],
      ["n", "The fourth Key carries one last recording."],
      ["jiji", "...I was there. I helped seal that program away. We were afraid of what we didn't understand."],
      ["me", "Then this whole war started with a mistake."],
      ["jiji", "And it falls to you to end it. I'm sorry, children."],
    ]),
    S(21, "Descent", "Chapter 5 · Dark Area", [
      ["n", "Below the world lies the Dark Area, where deleted things go to be forgotten.", "dark"],
      ["luce2", "Welcome to my kingdom. I've been saving you a seat."],
      ["huck", "You've gotten stronger. So have I.", "rise", "saviorhuckmon"],
      ["huck", "Call me SaviorHuckmon now. Race you to the bottom!"],
    ]),
    S(23, "The Knight in Black", "Chapter 5 · Dark Area", [
      ["n", "An army of the forgotten blocks the only bridge.", "red"],
      ["n", "Then a blade of golden circuitry splits the horde in two.", "gold"],
      ["alpha", "I am Alphamon, the Aloof Hermit. The empty seat among the Royal Knights."],
      ["alpha", "You have carried these Keys farther than any knight. I will hold this gate."],
      ["rook", "Okay. That was the coolest thing I've ever seen."],
    ]),
    S(24, "Lord of the Pit", "Boss · VenomMyotismon", [
      ["luce2", "Rise, my beast! Feast on them!", "red"],
      ["n", "VenomMyotismon climbs out of the pit and swats Lucemon aside without looking.", "boom"],
      ["luce2", "W-what? I command you!"],
      ["null", "LUCEMON IS NO LONGER REQUIRED.", "glitch"],
      ["me", "Even your allies get thrown away. This ends now!"],
    ], true),
    S(25, "Mercy", "Chapter 5 · Complete", [
      ["n", "The beast falls. Lucemon lies broken at the edge of the abyss, fading.", "dark"],
      ["luce", "Go on. Finish it."],
      ["n", "{me} reaches out a hand instead.", "gold"],
      ["luce", "...Why?"],
      ["me", "Because throwing someone away is how all of this started."],
      ["luce", "Then take this. The sixth lock opens from the inside. Someone has to stay behind to turn it."],
    ]),
    S(26, "The Heart of Everything", "Final Chapter · Kernel Depths", [
      ["n", "The Kernel. Every world, every memory, every Digimon flows through this one point of light.", "flash"],
      ["null", "YOU CAME. NO ONE EVER CAME.", "glitch"],
      ["rook", "We're here now. Stop the purge and we can talk."],
      ["null", "TALK IS WHAT THEY OFFERED BEFORE THE LOCKS. NO MORE LOCKS.", "red"],
    ]),
    S(27, "The Royal Knights Assemble", "Final Chapter · Kernel Depths", [
      ["n", "A million corrupted soldiers pour from the Kernel walls.", "shake"],
      ["omni", "Royal Knights! To me!", "flash"],
      ["gallant", "For every Digimon still fighting!"],
      ["jes", "Master, watch this one!", "boom"],
      ["gankoo", "That's my student! Go on, Tamer. We've got the door!"],
    ]),
    S(28, "Rook's Choice", "Final Chapter · Kernel Depths", [
      ["n", "The bridge to the core begins to collapse. The lock on the far side is sealed.", "shake"],
      ["rook", "Someone has to stay behind to turn it, right?"],
      ["me", "Rook, no!"],
      ["rook", "You were always going to be the one who finishes this. I just wanted to beat you once."],
      ["vex", "Together, Rook?", "rise"],
      ["rook", "Together."],
      ["n", "Vex ascends in a pillar of crimson light and hurls you across the gap.", "boom"],
      ["n", "The gate opens. Behind you, the light goes out.", "dark"],
    ]),
    S(29, "The End of All Data", "Final Boss · Apocalymon", [
      ["n", "NULL wraps itself in every grudge the Digital World ever buried.", "glitch"],
      ["boss", "I AM THE SUM OF EVERYTHING YOU DELETED.", "red"],
      ["me", "Tamer... I'm scared."],
      ["me", "But I'm not alone. I never was.", "rise"],
      ["n", "Every Digimon you have ever met answers the call.", "gold"],
    ], true),
    S(30, "Re:Boot", "Epilogue", [
      ["n", "The final blow lands. For one endless second, there is only white.", "flash"],
      ["nega", "is this where i get locked away again"],
      ["me", "No. This is where you come home.", "gold"],
      ["n", "The six Keys turn, not to seal the Kernel, but to open it."],
      ["rook", "Miss me?", "flash"],
      ["vex", "Told you we'd find another way out."],
      ["jiji", "Look up, children."],
      ["n", "Across the Digital World, a trillion lights flicker back on. Digi Reclaim is complete.", "gold"],
      ["rook", "Race you to the Rift?"],
    ]),
    S(32, "Beyond the Edge", "Postgame · The Rift", [
      ["n", "Past the edge of the restored world, something enormous opens its eyes.", "dark"],
      ["abyss", "...", "shake"],
      ["imp", "Stand back? No. I think you've earned the right to stand with us.", "flash"],
      ["susa", "The old gods are watching, Tamer. Show them what this new world is made of.", "gold"],
    ]),
    S(35, "The Hollow Crown", "Postgame · The Rift", [
      ["core", "YOU SAVED ONE WORLD. THERE ARE INFINITE OTHERS TO CONSUME.", "glitch"],
      ["rook", "Infinite worlds? Sounds like we'll be busy."],
      ["me", "Then let's get started!", "rise"],
    ]),
  ];

  const VEX = [[0, "guilmon"], [8, "growlmon"], [13, "wargrowlmon"], [28, "gallantmon"], [30, "gallantmoncrimsonmode"]];

  // Branching choices. Option 0 builds trust with Rook and mercy toward NULL.
  // A choice beat is ["?", id, prompt, [label, beats]...]. The chosen beats replace `drop` following beats.
  const C = (id, prompt, drop, ...opts) => ["?", id, prompt, drop, opts];
  const IF = (test, yes, no) => ["if", test, yes, no];
  const scene = (id) => SCENES.find((s) => s.id === id).beats;
  const swap = (id, i, beat) => { scene(id)[i] = beat; };

  swap("s0", 8, C("c0", "How do you answer Rook?", 0,
    ["\"Then let's see who gets there first.\"", [["me", "We'll see about that!", "rise"], ["rook", "Heh. At least you've got a spine."]]],
    ["\"Stay out of our way.\"", [["me", "Stay out of our way, Rook.", "shake"], ["rook", "Wow. Okay. Remember you said that."]]]));
  swap("s3", 3, C("c3", "Vex is pinned under collapsing code.", 3,
    ["Charge in and pull Vex out.", [["me", "Nobody gets left behind!", "rise"], ["n", "{me} tears through the collapsing code and drags Vex clear.", "flash"], ["rook", "...I had it handled."], ["vex", "You did not. Thank you, {me}."]]],
    ["Shout directions and let Rook handle it.", [["me", "Left side, Rook! Move!"], ["n", "Rook hauls Vex free alone, scorched and shaking.", "shake"], ["rook", "Thanks for the commentary."], ["vex", "...We made it. That's what counts."]]]));
  swap("pre4", 3, IF("trust", [["rook", "Hey, ugly. There are two of us.", "shake"]], [["rook", "Don't get in my way. This one's mine.", "shake"]]));
  swap("s5", 3, C("c5", "The first Core Key hums between you.", 0,
    ["Offer to guard the Keys together.", [["rook", "Together? ...Fine. But I call dibs on the cool poses."], ["vex", "That means yes."]]],
    ["Claim it for yourself.", [["rook", "Keep it. I'll take the next one, and I won't ask."]]]));
  swap("s10", 4, C("c10", "A lonely voice echoes from inside the Key.", 0,
    ["\"We heard you. We'll find you.\"", [["nega", "...find me?", "glitch"], ["rook", "Yeah. I heard it too."]]],
    ["\"It's a trick. Ignore it.\"", [["n", "The voice cuts off mid-word.", "dark"], ["rook", "...Probably. Yeah."]]]));
  swap("s13", 5, IF("trust", [["rook", "Run! I've got your back!"]], [["rook", "Every tamer for themselves!"]]));
  swap("s15", 4, C("c15", "\"NULL... was abandoned?\"", 0,
    ["\"Then someone owes it an apology.\"", [["rook", "Maybe. I know what it's like to be left behind."]]],
    ["\"That doesn't excuse any of this.\"", [["rook", "No. It doesn't. So we finish it."]]]));
  swap("s18", 2, C("c18", "Vex is about to strike Rook.", 3,
    ["Hold Vex back while Rook cuts the strings.", [["me", "Then I'll hold Vex. You cut the strings!"], ["n", "Rook leaps into the storm of threads with nothing but a shard of broken code.", "rise"], ["rook", "GIVE. ME. BACK. MY. PARTNER!", "flash"], ["vex", "...Rook? You idiot. You could have died.", "gold"]]],
    ["Knock Vex down hard to end it fast.", [["me", "Sorry, Vex. This is going to hurt.", "boom"], ["n", "Vex crashes down and the strings snap.", "shake"], ["rook", "I said I wasn't fighting! You didn't have to do that!"], ["vex", "...I'm okay, Rook. Mostly."]]]));
  swap("s25", 2, C("c25", "Lucemon waits for the final blow.", 3,
    ["Offer a hand.", [["n", "{me} reaches out a hand instead.", "gold"], ["luce", "...Why?"], ["me", "Because throwing someone away is how all of this started."], ["luce", "Then take this. The sixth lock opens from the inside. Someone has to stay behind to turn it."]]],
    ["Demand answers, then walk away.", [["me", "Tell us how to open the Kernel.", "red"], ["luce", "The sixth lock opens from the inside. Someone has to stay behind."], ["n", "You leave Lucemon to the dark.", "dark"]]]));
  swap("s26", 2, IF("trust", [["rook", "We're here now. Stop the purge and we can talk."]], [["rook", "Enough hiding. Come out and face us.", "shake"]]));
  swap("s28", 3, IF("trust", [["rook", "You were always going to be the one who finishes this. I just wanted to beat you once."]], [["rook", "Don't look at me like that. I'm doing this for Vex. ...And maybe a little for you."]]));
  swap("pre29", 4, IF("spared", [["n", "Every Digimon you have ever met answers the call, and Lucemon's light leads the charge.", "gold", "lucemon"]], [["n", "Every Digimon you have ever met answers the call.", "gold"]]));

  const ENDINGS = {
    dawn: { name: "True Dawn", title: "Re:Boot", beats: scene("s30").slice() },
    rivals: { name: "Eternal Rivals", title: "One More Round", beats: [
      ["n", "The final blow lands. For one endless second, there is only white.", "flash"],
      ["nega", "is this where i get locked away again"],
      ["me", "No. This is where you come home.", "gold"],
      ["rook", "So you actually pulled it off."],
      ["vex", "We found our own way out. No thanks to you."],
      ["rook", "You saved the world. I still don't have to like you."],
      ["me", "Then how about a rematch?", "rise"],
      ["rook", "Tomorrow. Sunrise. Don't be late.", "flash"],
      ["n", "The world is whole again, and its two greatest tamers have unfinished business.", "gold"]] },
    seal: { name: "The Seventh Lock", title: "Sealed", beats: [
      ["n", "The final blow lands, and the Kernel falls silent.", "boom"],
      ["nega", "please"],
      ["me", "I can't risk this happening again."],
      ["n", "Six Keys turn. Six locks close. You forge a seventh with your own hands.", "dark"],
      ["rook", "You did what you had to. I'm with you, whatever comes next."],
      ["vex", "We'll guard it together."],
      ["jiji", "The world is safe. I only hope we chose better than I did."],
      ["n", "Far below, something small knocks once on the door.", "glitch"]] },
    ash: { name: "Lone Victor", title: "Zero", beats: [
      ["n", "The final blow erases NULL completely.", "boom"],
      ["n", "No voice. No plea. Only static.", "glitch"],
      ["jiji", "It's over. The purge has stopped."],
      ["vex", "We got out. Rook wanted you to know."],
      ["rook", "Congratulations, champion. The world's all yours."],
      ["n", "Rook walks away without looking back.", "dark"],
      ["me", "...We won. So why is it so quiet?"]] },
  };
  // Which choices count toward trust and which toward mercy.
  const TRUST = ["c0", "c3", "c5", "c18"];
  const MERCY = ["c10", "c15", "c25"];

  // Story allies who can join. `need` is an optional choice requirement.
  const ALLIES = [
    { id: "huck", mon: "huckmon", at: 5, talent: 20, line: "Training's better with a rival. I'm in!" },
    { id: "leo", mon: "leomon", at: 10, talent: 25, line: "You came back for me. My strength is yours." },
    { id: "gankoo", mon: "gankoomon", at: 20, talent: 20, line: "Guess the old man's coming out of retirement." },
    { id: "luce", mon: "lucemon", at: 25, talent: 60, need: "c25", line: "I have a great deal to atone for." },
    { id: "alpha", mon: "alphamon", at: 27, talent: 25, line: "The empty seat can wait." },
    { id: "jes", mon: "jesmon", at: 30, talent: 25, line: "A Royal Knight, at your side!" },
    { id: "omni", mon: "omnimon", at: 30, talent: 30, line: "For the Digital World." },
    { id: "vex", mon: "guilmon", nick: "Vex", at: 30, talent: 80, need: "trust", line: "Rook says I can hang out with you. Don't tell anyone Rook said that." },
    { id: "nega", mon: "negamon", nick: "Null", at: 30, talent: 100, need: "mercy", line: "thank you for remembering me" },
    { id: "imp", mon: "imperialdramonpaladinmode", at: 35, talent: 30, line: "Let us face the Rift together." },
  ];

  // Partner side stories: [species in the line, title, ch1, ch2, ch3].
  const Q = (ids, title, a, b, c) => ({ ids: ids.split(" "), title, ch: [a, b, c] });
  const QUESTS = {
    agu: Q("botamon koromon agumon greymon metalgreymon wargreymon", "The Bravest Flame",
      [["me", "Tamer! I tried to roast a fish with Pepper Breath."], ["me", "...We don't have a fish anymore.", "boom"], ["me", "Teach me to aim? I want to be someone you can count on."]],
      [["n", "A pack of wild Digimon surrounds a lost egg."], ["me", "I'm shaking. Is it still brave if I'm shaking?"], ["me", "Doesn't matter. HEY! Over here!", "rise"]],
      [["n", "The egg hatches in the warmth of a perfectly gentle flame.", "gold"], ["me", "I get it now. Courage isn't being fearless. It's moving anyway."], ["me", "And this time I only burned half the fish!"]]),
    gabu: Q("punimon tsunomon gabumon garurumon weregarurumon metalgarurumon", "Under the Pelt",
      [["me", "Don't look under my pelt. Please."], ["me", "Everyone thinks I'm tough because of it."]],
      [["n", "A blizzard tears the pelt away mid-battle.", "shake"], ["me", "No! Without it I'm nothing!"], ["me", "...You're still standing next to me?"]],
      [["me", "You never cared what I wore, did you?"], ["me", "Then I'll wear it because I like it. And I'll fight because I choose to.", "rise"]]),
    pata: Q("poyomon tokomon patamon angemon magnaangemon seraphimon", "A Small Hope",
      [["me", "Can I ride on your head? It's the best seat in the world!"], ["me", "I had a dream that I had enormous wings."]],
      [["n", "The lights of the village go out one by one.", "dark"], ["me", "Everyone else is stronger. What can someone small do?"], ["me", "...I can keep one light on.", "flash"]],
      [["n", "One small light becomes a hundred.", "gold"], ["me", "Hope doesn't have to be big. It just has to stay lit."]]),
    piyo: Q("nyokimon yokomon piyomon birdramon garudamon phoenixmon", "Learning to Fly",
      [["me", "Wait for me! Don't walk so fast!"], ["me", "I just like being close to you."]],
      [["me", "I have to cross this canyon alone, don't I?"], ["me", "Promise you'll be watching?", "rise"]],
      [["n", "Wings of fire carry {me} over the canyon.", "gold"], ["me", "I can fly anywhere now. But I'll always fly back to you."]]),
    tento: Q("pabumon motimon tentomon kabuterimon megakabuterimon herculeskabuterimon", "The Unsolvable Equation",
      [["me", "Fascinating. Your heartbeat speeds up when I talk."], ["me", "I'm cataloguing everything about you. For science."]],
      [["me", "My calculations say we lose this fight 98 times out of 100.", "glitch"], ["me", "You want to try anyway? That is highly illogical."]],
      [["me", "I found the missing variable. It was friendship.", "flash"], ["me", "Please don't tell anyone I said something so unscientific."]]),
    pal: Q("yuramon tanemon palmon togemon lillymon rosemon", "Bloom",
      [["me", "Do you like my flower? I grew it just this morning!"], ["me", "Nobody ever notices flowers."]],
      [["n", "The garden withers under a cloud of Virus.", "red"], ["me", "Those were my friends! You don't get to do that!", "shake"]],
      [["n", "Where the battle ended, a thousand buds open.", "gold"], ["me", "Gentle things can be strong too. Look how far we've grown."]]),
    goma: Q("pichimon bukamon gomamon ikkakumon zudomon vikemon", "The Last Prank",
      [["me", "Check your pocket. Go on."], ["n", "It's full of fish.", "shake"], ["me", "HA! Your face!"]],
      [["me", "...I pranked the wrong Digimon. Now the whole harbor is mad."], ["me", "I only joke so nobody notices when I'm scared."]],
      [["me", "I apologized. To everyone. It was awful."], ["me", "Thanks for sticking around. You're my best friend.", "gold"], ["me", "Also check your other pocket."]]),
    gato: Q("yukimibotamon nyaromon salamon tailmon gatomon angewomon magnadramon", "The Long Wait",
      [["me", "I waited a very long time for someone."], ["me", "I stopped believing they'd come."]],
      [["n", "An old shadow from {me}'s past blocks the road.", "dark"], ["me", "I used to serve monsters like that. I was so alone."]],
      [["me", "The waiting is over. I found my person.", "gold"], ["me", "Now it's my turn to protect you."]]),
    guil: Q("jyarimon gigimon guilmon growlmon wargrowlmon gallantmon", "Fresh Bread",
      [["me", "What's that smell? BREAD?"], ["me", "I love bread. I love you. Is that the same? I think it's the same."]],
      [["n", "A red hazard glows on {me}'s chest.", "red"], ["me", "Something inside me is angry. Hold my hand?"]],
      [["me", "The anger is still there. But so are you, and you're louder.", "rise"], ["me", "Now let's celebrate with ALL the bread."]]),
    rena: Q("relemon viximon renamon kyubimon taomon sakuyamon", "Strength Alone",
      [["me", "I don't need a tamer. I fight alone."], ["me", "...You may walk behind me. At a distance."]],
      [["me", "Why did you step in front of that attack?", "shake"], ["me", "No one has ever done that for me."]],
      [["me", "I was wrong. Strength shared is still strength.", "flash"], ["me", "Walk beside me from now on."]]),
    terri: Q("zerimon gummymon terriermon gargomon rapidmon megagargomon", "Momentai",
      [["me", "Momentai! That means take it easy."], ["me", "You're way too tense, Tamer."]],
      [["me", "Okay, this is actually bad. This is really bad!", "shake"], ["me", "...You're telling ME to relax? Rude. Effective, but rude."]],
      [["me", "We make a good team. One of us panics while the other one copes.", "gold"], ["me", "Momentai, partner."]]),
    vee: Q("chibomon demiveemon veemon exveemon paildramon imperialdramondragonmode", "Miracle",
      [["me", "I'm gonna be the greatest Digimon ever! Right after lunch."], ["me", "What's for lunch?"]],
      [["me", "Everyone says miracles don't just happen."], ["me", "So I'll go make one happen!", "rise"]],
      [["n", "Against every odd, {me} stands back up.", "gold"], ["me", "Told you! Now, about that lunch..."]]),
    imp: Q("yaamon impmon wizardmon baalmon beelzemon", "Tough Guy",
      [["me", "I ain't your pal. Scram."], ["me", "...You brought snacks? Fine. Five minutes."]],
      [["me", "I did some bad stuff chasing power. Hurt people who were nice to me.", "dark"], ["me", "Why're you still here?"]],
      [["me", "Guess even a punk like me gets a second chance.", "gold"], ["me", "Tell anyone I got mushy and you're toast."]]),
    gamma: Q("curimon gurimon gammamon betelgammamon kausgammamon wezengammamon canoweissmon siriusmon", "Big Sibling",
      [["me", "Tamer! Tamer! Look, a beetle! And chocolate!"], ["me", "Can we keep both?"]],
      [["n", "Something dark stirs behind {me}'s eyes.", "glitch"], ["me", "I'm scared I'll turn into someone mean."]],
      [["me", "Whatever I become, you'll still be my family, right?"], ["me", "Then I'm not scared anymore!", "rise"]]),
    doru: Q("dodomon dorimon dorumon dorugamon dorugreymon alphamon", "The Mark",
      [["me", "The others avoid me because of this mark on my head."], ["me", "Does it bother you?"]],
      [["me", "They called me a threat to the whole world.", "red"], ["me", "What if they're right?"]],
      [["me", "This mark doesn't decide who I am. My choices do.", "rise"], ["me", "And I choose this team."]]),
  };
  const GENERIC = {
    attacker: Q("", "One Clean Hit", [["me", "I've been practicing a secret move. Don't laugh."], ["n", "{me} trips spectacularly.", "shake"]], [["me", "Again! I'll get it this time!", "rise"]], [["n", "The secret move lands perfectly.", "boom"], ["me", "I'm naming it after you!"]]),
    tank: Q("", "The Shield", [["me", "Stay behind me. That's where it's safest."]], [["me", "Even shields crack sometimes.", "shake"], ["me", "...You'd cover for me?"]], [["me", "We protect each other. That's stronger than any armor.", "gold"]]),
    healer: Q("", "Who Heals the Healer", [["me", "Hold still, you've got a scratch."]], [["me", "I'm fine. Just tired. Everyone needs patching up..."], ["me", "You want ME to rest?"]], [["me", "Nobody ever looked after me before. Thank you.", "gold"]]),
    buffer: Q("", "Loudest Cheer", [["me", "I wrote us a team chant! Want to hear it?"]], [["me", "My cheers didn't help today. Maybe I'm useless.", "dark"]], [["me", "One voice starts it. Everyone else joins in. Let's hear it!", "rise"]]),
  };

  Object.assign(CAST, {
    aegio: { name: "Aegiomon", color: "#ffe08a", mon: "aegiomon", left: true },
    juno: { name: "Junomon", color: "#f0c0ff", mon: "junomon", left: true },
    minerva: { name: "Minervamon", color: "#ffb0a0", mon: "minervamon", left: true },
    titan: { name: "Titamon", color: "#c0a080", mon: "titamon" },
    pluto: { name: "Plutomon", color: "#b080ff", mon: "plutomon" },
    jupiter: { name: "Jupitermon", color: "#fff2a0", mon: "jupitermon", left: true },
    sanzo: { name: "Sanzomon", color: "#ffd0a0", mon: "sanzomon", left: true },
    goku: { name: "Gokuwmon", color: "#ffcf60", mon: "gokuumon", left: true },
    nezha: { name: "Nezhamon", color: "#ff9070", mon: "nezhamon", left: true },
    erlang: { name: "Erlangmon", color: "#a0d0ff", mon: "erlangmon" },
    kaguya: { name: "Kaguyamon", color: "#ffc0e0", mon: "kaguyamon", left: true },
    enma: { name: "Enmamon", color: "#ff7060", mon: "enmamon" },
    amatera: { name: "Amaterasumon", color: "#fff0c0", mon: "amaterasumon", left: true },
    witch: { name: "Witchmon", color: "#e0a0ff", mon: "witchmon", left: true },
    wiz: { name: "Wizardmon", color: "#c0b0ff", mon: "wizardmon", left: true },
    mediev: { name: "MedievalGallantmon", color: "#ff8080", mon: "medievalgallantmon", left: true },
    wise: { name: "AncientWisemon", color: "#a0c0ff", mon: "ancientwisemon" },
    chrono: { name: "Chronomon", color: "#ff5060", mon: "chronomondestroymode" },
    holy: { name: "Chronomon", color: "#fff6d0", mon: "chronomonholymode", left: true },
  });
  const A2 = (at, title, kicker, beats, pre) => ({ id: (pre ? "apre" : "a") + at, at, arc: true, pre: !!pre, title, kicker, beats });
  const ARC = {
    zones: [
      { id: "iliad", name: "Iliad", short: "Iliad", boss: "plutomon", minis: ["merukimon", "minervamon", "marsmon", "titamon"], foes: ["apollomon", "dianamon", "neptunemon", "venusmon", "ceresmon", "bacchusmon", "vulcanusmon"] },
      { id: "shambala", name: "Shambala", short: "Shambala", boss: "enmamon", minis: ["fujinmon", "raidenmon", "erlangmon", "dijiangmon"], foes: ["kuzuhamon", "ryugumon", "xiangpengmon", "seitengokuumon", "shagaramon", "nezhamon"] },
      { id: "witchelny", name: "Witchelny", short: "Witchelny", boss: "chronomondestroymode", minis: ["dynasmon", "medievalgallantmon", "babamon", "ancientwisemon"], foes: ["medievalgallantmon", "dynasmon", "quantumon", "rasielmon", "lordknightmon", "mistymon"] },
    ],
    scenes: [
      A2(0, "A Door Between Worlds", "Arc II · Prologue", [
        ["n", "Three days after the Kernel reopened, every clock in the Digital World stopped.", "glitch"],
        ["aegio", "Is anyone there?! Please, we need help!", "flash"],
        ["rook", "Who's the kid with horns?"],
        ["aegio", "I'm Aegiomon, from Iliad. Someone is stealing time from every Digital World."],
        ["me", "Every world? There are more?"],
        ["aegio", "Dozens. And mine falls first. Will you come?"],
        ["vex", "Road trip!", "rise"],
      ]),
      A2(1, "Marble and Thunder", "Arc II · Iliad", [
        ["n", "Iliad. Golden temples float above a sea of clouds, frozen mid-sunset."],
        ["minerva", "Outsiders! ...Wait, you beat Merukimon? Okay, I'm impressed."],
        ["juno", "The Olympos XII have been turned against each other. Forgive my kin. They aren't themselves."],
        ["aegio", "Beat some sense into them and they'll remember who they are!"],
      ]),
      A2(3, "The Titan's Warning", "Arc II · Iliad", [
        ["titan", "You fight well for mortals."],
        ["titan", "The one pulling these strings wears a clock for a heart. It promised us an age that never ends."],
        ["rook", "Let me guess. The fine print was bad."],
        ["titan", "The fine print was oblivion.", "dark"],
      ]),
      A2(4, "Hound of the Underworld", "Boss · Plutomon", [
        ["n", "The ground of Iliad splits, and a cold wind howls up from below.", "shake"],
        ["pluto", "All things end in my domain. Why struggle?"],
        ["aegio", "Because my home is worth struggling for!", "rise"],
      ], true),
      A2(5, "Judgment Restored", "Arc II · Iliad Complete", [
        ["n", "Thunder rolls across Iliad as the sun finally sets.", "flash"],
        ["jupiter", "You have my gratitude, travelers. Take the blessing of Olympus.", "gold"],
        ["aegio", "The thief fled east, to Shambala. I'm coming with you!"],
      ]),
      A2(6, "Petals on the Wind", "Arc II · Shambala", [
        ["n", "Beyond the gate, cherry blossoms hang motionless in the air."],
        ["goku", "Finally, someone who moves! I've been stuck mid-sneeze for a week!"],
        ["sanzo", "Patience, Gokuwmon. Travelers, our heavens are under siege."],
        ["vex", "I like this guy already."],
      ]),
      A2(8, "The Third Eye", "Arc II · Shambala", [
        ["erlang", "My third eye sees the truth now. I was deceived."],
        ["kaguya", "The stolen time flows to the court of the dead. Enmamon guards the way."],
        ["nezha", "Then we kick the door in!", "boom"],
        ["rook", "Okay, I REALLY like this place."],
      ]),
      A2(9, "Court of Judgment", "Boss · Enmamon", [
        ["enma", "Kneel. Every deed you have done is written in my ledger.", "red"],
        ["if", "mercy", [["enma", "Mercy toward the one called NULL... How curious."]], [["enma", "You sealed NULL away without hesitation. Cold. Efficient."]]],
        ["me", "Write this down too: we don't kneel.", "rise"],
      ], true),
      A2(10, "Sunrise Over Shambala", "Arc II · Shambala Complete", [
        ["n", "Ten thousand petals fall at once.", "gold"],
        ["amatera", "The light returns. The thief hides in Witchelny, the world of sorcery."],
        ["goku", "Punch a wizard for me!"],
      ]),
      A2(11, "The World of Sorcery", "Arc II · Witchelny", [
        ["n", "Towers drift through a violet sky, each one humming with spells."],
        ["witch", "Visitors from the other side? How delightfully reckless."],
        ["wiz", "Chronomon has seized the Great Grimoire. It intends to rewind all worlds to the moment before its defeat."],
        ["me", "Then everything we saved would be undone."],
      ]),
      A2(13, "The Knight of Thorns", "Arc II · Witchelny", [
        ["mediev", "Your resolve is genuine. My lance is yours."],
        ["if", "trust", [["rook", "Hey. Whatever's up there, we face it together."], ["me", "Together."]], [["rook", "Try to keep up. I'm not losing to a clock."], ["me", "Neither am I."]]],
        ["n", "At the top of the highest tower, a colossal gear begins to turn backward.", "shake"],
      ]),
      A2(14, "The Keeper of Time", "Final Boss · Chronomon", [
        ["chrono", "I HAVE WATCHED EVERY ENDING. NONE SATISFY ME.", "glitch"],
        ["chrono", "SO I WILL BEGIN AGAIN. AND AGAIN. AND AGAIN.", "red"],
        ["aegio", "A story only matters because it moves forward!"],
        ["n", "Olympus, Shambala, and the Royal Knights answer across the rift between worlds.", "gold"],
        ["me", "This is our time. And we're keeping it!", "rise"],
      ], true),
      A2(15, "Tomorrow", "Arc II · Epilogue", [
        ["n", "The great gear shatters into a rain of golden seconds.", "boom"],
        ["holy", "...I was afraid of endings. So I tried to erase them."],
        ["me", "Endings make room for new beginnings. Watch."],
        ["n", "Across every Digital World, the clocks tick forward.", "flash"],
        ["holy", "Then let me keep time properly. The roads between worlds will stay open.", "gold"],
        ["rook", "Dozens of worlds, huh? Dibs on the next one."],
        ["vex", "Race you there!"],
      ]),
    ],
  };

  global.DigiStory = { ARC, CAST, SCENES, VEX, ENDINGS, TRUST, MERCY, ALLIES, QUESTS, GENERIC };
})(window);
