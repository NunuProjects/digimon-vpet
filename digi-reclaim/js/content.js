(function (global) {
  const MOVES = {
    agumon: "Pepper Breath", greymon: "Nova Blast", metalgreymon: "Giga Blaster", wargreymon: "Terra Force",
    skullgreymon: "Ground Zero", blackwargreymon: "Terra Destroyer", agumon2006animeversion: "Pepper Breath",
    geogreymon: "Mega Flame", rizegreymon: "Trident Revolver", shinegreymon: "Glorious Burst",
    gabumon: "Blue Blaster", garurumon: "Howling Blaster", weregarurumon: "Wolf Claw", metalgarurumon: "Metal Wolf Claw",
    gaomon: "Rolling Upper", gaogamon: "Spiral Blow", machgaogamon: "Winning Knuckle", miragegaogamon: "Full Moon Blaster",
    piyomon: "Spiral Twister", birdramon: "Meteor Wing", garudamon: "Wing Blade", phoenixmon: "Starlight Explosion",
    tentomon: "Super Shocker", kabuterimon: "Electro Shocker", megakabuterimon: "Horn Buster", herculeskabuterimon: "Giga Blaster",
    palmon: "Poison Ivy", togemon: "Needle Spray", lillymon: "Flower Cannon", rosemon: "Forbidden Temptation",
    gomamon: "Marching Fishes", ikkakumon: "Harpoon Torpedo", zudomon: "Vulcan's Hammer", vikemon: "Arctic Blizzard", plesiomon: "Sorrow Blue",
    patamon: "Boom Bubble", angemon: "Hand of Fate", magnaangemon: "Gate of Destiny", seraphimon: "Strike of the Seven Stars",
    gatomon: "Lightning Paw", tailmon: "Lightning Paw", salamon: "Puppy Howling", angewomon: "Celestial Arrow", magnadramon: "Fire Tornado", ophanimon: "Sefirot Crystal",
    veemon: "Vee Headbutt", exveemon: "Vee Laser", paildramon: "Desperado Blaster", flamedramon: "Fire Rocket", lighdramon: "Electric Bite", magnamon: "Magna Blast",
    imperialdramondragonmode: "Mega Crusher", imperialdramonfightermode: "Positron Laser", imperialdramonpaladinmode: "Omni Sword",
    wormmon: "Sticky Net", stingmon: "Spiking Strike", hawkmon: "Feather Strike", aquilamon: "Grand Horn", silphymon: "Top Gun", halsemon: "Tempest Wing",
    armadillomon: "Diamond Shell", ankylomon: "Tail Hammer", shakkoumon: "Justice Beam", digmon: "Gold Rush",
    guilmon: "Pyro Sphere", growlmon: "Pyro Blaster", wargrowlmon: "Atomic Blaster", gallantmon: "Lightning Joust", gallantmoncrimsonmode: "Crimson Light",
    terriermon: "Bunny Blast", gargomon: "Gargo Laser", rapidmon: "Rapid Fire", megagargomon: "Gargo Missile",
    renamon: "Diamond Storm", kyubimon: "Dragon Wheel", taomon: "Talisman of Light", sakuyamon: "Spirit Strike",
    impmon: "Badda-Boom", beelzemon: "Double Impact", beelzemonblastmode: "Corona Destroyer", lopmon: "Blazing Ice",
    leomon: "Fist of the Beast King", saberleomon: "Nail Crusher",
    omnimon: "Supreme Cannon", alphamon: "Digitalize of Soul", ulforceveedramon: "Shining V Force", jesmon: "Tekken Seibai",
    dorumon: "Metal Cannon", dorugamon: "Power Metal", dorugreymon: "Metal Meteor", huckmon: "Baby Flame", grapleomon: "The King of Fists", dorugoramon: "Brave Metal",
    devimon: "Death Claw", myotismon: "Crimson Lightning", venommyotismon: "Venom Infusion", ladydevimon: "Darkness Wave",
    etemon: "Concert Crush", ogremon: "Pummel Whack", kuwagamon: "Scissor Claw", meramon: "Burning Fist", seadramon: "Ice Blast",
    shellmon: "Hydro Pressure", andromon: "Lightning Blade", machinedramon: "Giga Cannon", piedmon: "Trump Sword",
    puppetmon: "Puppet Pummel", metalseadramon: "River of Power", diaboromon: "Catastrophe Cannon", apocalymon: "Darkness Zone",
    lucemon: "Grand Cross", wizardmon: "Thunder Ball", betamon: "Electric Shock", elecmon: "Sparkling Thunder", gotsumon: "Rock Fist",
    hagurumon: "Cog Crusher", kudamon: "Holy Shot", lalamon: "Seed Blast", falcomon: "Scratch Smash", dracomon: "Baby Breath",
    coronamon: "Corona Flame", lunamon: "Tear Shot", gammamon: "Horn Attack", agunimon: "Pyro Tornado",
    lobomon: "Lobo Kendo", susanomon: "Celestial Blade", examon: "Avalon's Gate", keramon: "Bug Blaster", bakemon: "Hell's Hand",
    numemon: "Party Time", sukamon: "Party Time", tyrannomon: "Blaze Blast", unimon: "Holy Shot", centarumon: "Solar Ray",
    monochromon: "Volcanic Strike", airdramon: "Spinning Needle", whamon: "Tidal Wave", megadramon: "Dark Side Attack",
    gigadramon: "Giga Byte Wing", knightmon: "Berserk Sword", mastemon: "Chaos Degrade", ordinemon: "End of the World",
    cherubimongood: "Heaven's Judgment", cherubimonblack: "Lightning Spear", millenniummon: "Time Unlimited",
    zeedmillenniummon: "Time Destroyer", lucemonsatanmode: "Purgatorial Flame", lilithmon: "Phantom Pain", creepymon: "Flame Inferno",
    belphemonragemode: "Lampranthus", barbamon: "Pandemonium Lost", leviamon: "Cauda", sistermonciel: "Tekken Seisai",
  };

  const SETS = [
    { id: "greymon", name: "Greymon line", ids: ["agumon", "greymon", "metalgreymon", "wargreymon"], kind: "power", bonus: 10 },
    { id: "garurumon", name: "Garurumon line", ids: ["gabumon", "garurumon", "weregarurumon", "metalgarurumon"], kind: "power", bonus: 10 },
    { id: "gallant", name: "Gallantmon line", ids: ["guilmon", "growlmon", "wargrowlmon", "gallantmon"], kind: "power", bonus: 10 },
    { id: "sakuya", name: "Sakuyamon line", ids: ["renamon", "kyubimon", "taomon", "sakuyamon"], kind: "income", bonus: 15 },
    { id: "gargo", name: "MegaGargomon line", ids: ["terriermon", "gargomon", "rapidmon", "megagargomon"], kind: "income", bonus: 15 },
    { id: "angel", name: "Angels", ids: ["patamon", "angemon", "magnaangemon", "seraphimon"], kind: "income", bonus: 15 },
    { id: "plant", name: "Jungle", ids: ["palmon", "togemon", "lillymon", "rosemon"], kind: "income", bonus: 15 },
    { id: "sea", name: "Deep Savers", ids: ["gomamon", "ikkakumon", "zudomon", "vikemon"], kind: "income", bonus: 15 },
    { id: "bug", name: "Nature Spirits", ids: ["tentomon", "kabuterimon", "megakabuterimon", "herculeskabuterimon"], kind: "power", bonus: 10 },
    { id: "bird", name: "Wind Guardians", ids: ["piyomon", "birdramon", "garudamon", "phoenixmon"], kind: "power", bonus: 10 },
    { id: "dna", name: "DNA partners", ids: ["paildramon", "silphymon", "shakkoumon"], kind: "power", bonus: 10 },
    { id: "masters", name: "Dark Masters", ids: ["metalseadramon", "puppetmon", "machinedramon", "piedmon"], kind: "power", bonus: 15 },
    { id: "knights", name: "Royal Knights", ids: ["omnimon", "gallantmon", "alphamon", "ulforceveedramon", "jesmon"], kind: "power", bonus: 20 },
    { id: "lords", name: "Demon Lords", ids: ["creepymon", "lilithmon", "beelzemon", "barbamon", "leviamon", "belphemonragemode", "lucemonsatanmode"], kind: "power", bonus: 25 },
    { id: "bosses", name: "Zone conquerors", ids: ["devimon", "dragomon", "machinedramon", "piedmon", "venommyotismon", "apocalymon"], kind: "income", bonus: 30 },
  ];

  const ROLES = {
    attacker: { name: "Attacker", info: "Deals full damage." },
    healer: { name: "Healer", info: "Heals the most hurt ally every 3s. 85% damage." },
    tank: { name: "Tank", info: "Draws attacks, has 2x HP, and shields the team. 85% damage." },
    buffer: { name: "Booster", info: "Boosts team damage by 15%. 85% damage." },
  };

  function roleFor(type, seed) {
    const t = String(type || "").toLowerCase();
    if (/angel|holy|fairy|plant|cherub/.test(t) && !/fallen|knight/.test(t)) return "healer";
    if (/machine|cyborg|rock|ore|armor|ankylo|crustacean|mollusk|knight|weapon/.test(t)) return "tank";
    if (/wizard|puppet|ghost|fairy|enhancement|bewitching|mutant/.test(t)) return "buffer";
    if (/dragon|dinosaur|beast|demon|insect|reptile|warrior|oni|bird/.test(t)) return "attacker";
    return ["attacker", "attacker", "healer", "tank", "buffer"][seed % 5];
  }

  global.DigiContent = { MOVES, SETS, ROLES, roleFor };
})(window);
