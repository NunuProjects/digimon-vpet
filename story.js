(function () {
  "use strict";

  const STORY_ID = "watch-with-me";
  const STORY_EDITION = "manuscript-7749";
  const STORY_FILES = [
    "data/story/meta.json",
    "data/story/chapter1.json",
    "data/story/chapter2.json",
    "data/story/chapter3.json",
    "data/story/chapter4.json",
    "data/story/chapter5.json",
    "data/story/chapter6.json",
    "data/story/chapter7.json",
    "data/story/chapter8.json",
    "data/story/sides.json",
    "data/story/interludes.json",
  ];

  const HUMAN_CAST = {
    ivo: true,
    voss: true,
    ward: true,
    ruth: true,
    nico: true,
    sera: true,
    lenore: true,
  };

  const state = {
    ready: false,
    meta: null,
    nodes: {},
    error: "",
  };

  function freshProgress() {
    return {
      node: "",
      line: 0,
      flags: {},
      bond: 2,
      journal: [],
      ending: "",
      partnerKey: "",
      seenBridge: "",
      chapter: 1,
      storyId: STORY_ID,
      edition: STORY_EDITION,
      restarted: false,
    };
  }

  function hadAnyProgress(story) {
    return Boolean(
      story.node ||
      story.ending ||
      story.chapter > 1 ||
      (Array.isArray(story.journal) && story.journal.length) ||
      (story.flags && Object.keys(story.flags).length)
    );
  }

  function hadOldProgress(story) {
    if (!story || typeof story !== "object") return false;
    if (story.storyId === STORY_ID && story.edition === STORY_EDITION) return false;
    if (story.storyId === STORY_ID) return hadAnyProgress(story);
    return Boolean(
      story.node ||
      story.ending ||
      story.chapter > 1 ||
      (Array.isArray(story.journal) && story.journal.length) ||
      (story.flags && Object.keys(story.flags).length)
    );
  }

  function progressOf(collection) {
    if (!collection.story || typeof collection.story !== "object") collection.story = freshProgress();
    let story = collection.story;
    if (story.storyId !== STORY_ID || story.edition !== STORY_EDITION) {
      const restarted = hadOldProgress(story);
      story = freshProgress();
      story.restarted = restarted;
      if (restarted) story.flags.restartNotice = true;
      collection.story = story;
    }
    story.flags = story.flags && typeof story.flags === "object" ? story.flags : {};
    story.journal = Array.isArray(story.journal) ? story.journal.slice(-80) : [];
    story.bond = Math.max(0, Math.min(10, Number(story.bond) || 0));
    story.node = typeof story.node === "string" ? story.node : "";
    story.line = Math.max(0, Number(story.line) || 0);
    story.ending = typeof story.ending === "string" ? story.ending : "";
    story.partnerKey = typeof story.partnerKey === "string" ? story.partnerKey : "";
    story.seenBridge = typeof story.seenBridge === "string" ? story.seenBridge : "";
    story.chapter = Math.max(1, Number(story.chapter) || 1);
    story.storyId = STORY_ID;
    story.edition = STORY_EDITION;
    story.restarted = Boolean(story.restarted);
    return story;
  }

  async function load() {
    const parts = await Promise.all(STORY_FILES.map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error("Could not load " + path);
      return response.json();
    }));
    state.meta = parts[0];
    state.nodes = {};
    parts.slice(1).forEach((part) => {
      Object.keys(part.nodes || {}).forEach((id) => {
        state.nodes[id] = part.nodes[id];
      });
    });
    state.ready = true;
    return state;
  }

  function fill(text, ctx) {
    const partner = ctx.partnerName || "your partner";
    return String(text || "")
      .replaceAll("{partner}", partner)
      .replaceAll("{stage}", ctx.stageLabel || "")
      .replaceAll("{personality}", ctx.personalityName || "")
      .replaceAll("{species}", ctx.speciesName || "");
  }

  function stageOrder(stage) {
    return { egg: 0, baby: 1, rookie: 2, champion: 3, ultimate: 4 }[stage] || 0;
  }

  function meets(require, ctx, story) {
    if (!require) return true;
    if (require.flag && !story.flags[require.flag]) return false;
    if (require.flag2 && !story.flags[require.flag2]) return false;
    if (require.anyFlag && !require.anyFlag.some((key) => story.flags[key])) return false;
    if (require.notFlag && story.flags[require.notFlag]) return false;
    if (require.notFlag2 && story.flags[require.notFlag2]) return false;
    if (require.minBond != null && story.bond < require.minBond) return false;
    if (require.maxBond != null && story.bond > require.maxBond) return false;
    if (require.minHappiness != null && (ctx.happiness || 0) < require.minHappiness) return false;
    if (require.minDiscipline != null && (ctx.discipline || 0) < require.minDiscipline) return false;
    if (require.minStage && stageOrder(ctx.stage) < stageOrder(require.minStage)) return false;
    if (require.maxStage && stageOrder(ctx.stage) > stageOrder(require.maxStage)) return false;
    if (require.personality && ctx.personality !== require.personality) return false;
    if (require.species && ctx.speciesId !== require.species) return false;
    if (require.notSpecies && ctx.speciesId === require.notSpecies) return false;
    return true;
  }

  function linesOf(node) {
    if (!node) return [];
    if (Array.isArray(node.lines) && node.lines.length) return node.lines;
    return [{
      speaker: node.speaker || "",
      cast: node.cast || "",
      text: node.text || "",
      partner: node.partner,
    }];
  }

  function currentLine(node, story) {
    const lines = linesOf(node);
    if (!lines.length) return { speaker: "", cast: "", text: "" };
    const index = Math.min(story.line || 0, lines.length - 1);
    return lines[index];
  }

  function atLastLine(node, story) {
    const lines = linesOf(node);
    return (story.line || 0) >= Math.max(0, lines.length - 1);
  }

  function partnerLine(line, ctx) {
    if (!line || !line.partner) return "";
    if (typeof line.partner === "string") return fill(line.partner, ctx);
    const spoken = line.partner[ctx.personality] || line.partner.curious || "";
    return fill(spoken, ctx);
  }

  function remember(story, node, ctx) {
    if (!node || node.hub) return;
    const line = currentLine(node, { line: 0 });
    const text = fill(line.text || node.text, ctx).split("\n")[0];
    if (!text) return;
    const speaker = fill(line.speaker || "", ctx);
    const entry = speaker ? `${speaker}: ${text}` : text;
    if (story.journal[story.journal.length - 1] !== entry) story.journal.push(entry);
    if (story.journal.length > 80) story.journal = story.journal.slice(-80);
  }

  function applyEffects(node, ctx, story) {
    if (!node) return;
    if (node.set) Object.keys(node.set).forEach((key) => { story.flags[key] = node.set[key]; });
    if (node.bond) story.bond = Math.max(0, Math.min(10, story.bond + node.bond));
    if (node.chapter) story.chapter = Math.max(story.chapter, node.chapter);
    if (node.ending) story.ending = node.ending;
    if (node.reward && ctx.applyReward) ctx.applyReward(node.reward);
  }

  function currentNode(story) {
    const id = story.node || (state.meta && state.meta.start) || "";
    return state.nodes[id] || null;
  }

  function nextOf(node, ctx, story) {
    if (node && Array.isArray(node.nextIf)) {
      for (const rule of node.nextIf) {
        if (meets(rule.require, ctx, story)) return rule.next;
      }
    }
    return node && node.next;
  }

  function visibleChoices(node, ctx, story) {
    if (!atLastLine(node, story)) return [];
    return (node.choices || []).filter((choice) => {
      if (!choice.require || meets(choice.require, ctx, story)) return true;
      return Boolean(choice.locked || choice.showLocked);
    });
  }

  function castId(line, ctx) {
    if (!line) return ctx.speciesId || "";
    if (line.cast === "partner") return ctx.speciesId || "";
    if (line.cast) return line.cast;
    return "";
  }

  function isHumanCast(cast) {
    return Boolean(cast && HUMAN_CAST[cast]);
  }

  window.VPET_STORY = {
    load,
    freshProgress,
    progressOf,
    isReady: () => state.ready,
    meta: () => state.meta,
    nodes: () => state.nodes,
    nodeCount: () => Object.keys(state.nodes).length,
    storyId: () => STORY_ID,
    fill,
    partnerLine,
    meets,
    currentNode,
    nextOf,
    currentLine,
    atLastLine,
    linesOf,
    visibleChoices,
    castId,
    isHumanCast,
    remember,
    applyEffects,
    startNode() {
      return (state.meta && state.meta.start) || "";
    },
  };
})();
